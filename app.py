"""Budget Tracker Application

A Flask-based web application for tracking income, expenditures,
and savings goals.
"""
import os
from decimal import Decimal, ROUND_HALF_UP
from flask import (
    Flask,
    render_template,
    redirect,
    url_for,
    flash,
    request,
)
from flask_wtf import CSRFProtect
from werkzeug.middleware.proxy_fix import ProxyFix

from models import db, Income, Expenditure, Goal
from forms import IncomeForm, ExpenditureForm, GoalForm


def create_app() -> Flask:
    """Create and configure the Flask application instance.

    Returns:
        Flask: Configured Flask application instance
    """
    app = Flask(__name__, instance_relative_config=True)

    app.config['SECRET_KEY'] = os.environ.get(
        'SECRET_KEY', 'dev-secret-key-change-me'
    )

    os.makedirs(app.instance_path, exist_ok=True)
    db_path = os.path.join(app.instance_path, 'budget.db')
    app.config['SQLALCHEMY_DATABASE_URI'] = (
        f'sqlite:///{db_path}'
    )
    app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

    db.init_app(app)
    with app.app_context():
        db.create_all()

    CSRFProtect(app)

    app.wsgi_app = ProxyFix(app.wsgi_app)

    register_routes(app)
    return app


def register_routes(app: Flask) -> None:
    """Register all application routes."""
    @app.route('/')
    def index():
        """Render dashboard overview with balances and goal progress."""
        incomes = Income.query.order_by(Income.created_at.desc()).all()
        expenditures = (
            Expenditure.query.order_by(
                Expenditure.created_at.desc()
            ).all()
        )
        goal = Goal.query.first()

        total_income = sum(
            (i.amount for i in incomes),
            Decimal('0'),
        )
        total_expenditure = sum(
            (e.amount for e in expenditures),
            Decimal('0'),
        )
        balance = total_income - total_expenditure

        goal_progress = None
        goal_saved_amount = None
        goal_remaining_amount = None
        goal_percent = None
        if goal and goal.target_amount > 0:
            saved_raw = max(Decimal('0'), balance)
            goal_saved_amount = min(saved_raw, goal.target_amount)
            if balance < 0:
                goal_remaining_amount = goal.target_amount + abs(balance)
            else:
                goal_remaining_amount = max(
                    goal.target_amount - goal_saved_amount,
                    Decimal('0'),
                )
            ratio = (
                goal_saved_amount / goal.target_amount
                if goal.target_amount
                else Decimal('0')
            )
            goal_progress = max(Decimal('0'), min(Decimal('1'), ratio))
            _pct = goal_progress * 100
            goal_percent = _pct.quantize(
                Decimal('0.01'), rounding=ROUND_HALF_UP
            )

        return render_template(
            'index.html',
            incomes=incomes,
            expenditures=expenditures,
            goal=goal,
            total_income=total_income,
            total_expenditure=total_expenditure,
            balance=balance,
            goal_progress=goal_progress,
            goal_saved_amount=goal_saved_amount,
            goal_remaining_amount=goal_remaining_amount,
            goal_percent=goal_percent,
        )

    # Income routes.
    @app.route('/incomes')
    def list_incomes():
        """List incomes with pagination and totals."""
        page = max(int(request.args.get('page', 1)), 1)
        per_page = 10
        query = Income.query.order_by(Income.created_at.desc())
        total_items = query.count()
        total_pages = max((total_items + per_page - 1) // per_page, 1)
        offset = (page - 1) * per_page
        items = query.offset(offset).limit(per_page).all()
        total_amount = sum(
            (i.amount for i in query.all()),
            Decimal('0'),
        )
        return render_template(
            'incomes/list.html',
            items=items,
            total_amount=total_amount,
            page=page,
            total_pages=total_pages,
            total_items=total_items,
            per_page=per_page,
        )

    @app.route('/incomes/new', methods=['GET', 'POST'])
    def new_income():
        """Create a new income entry via modal or redirect."""
        form = IncomeForm()
        if form.validate_on_submit():
            # Ensure trimmed name is unique before saving.
            normalized_name = form.name.data.strip() if form.name.data else ''
            if Income.query.filter_by(name=normalized_name).first():
                form.name.errors.append('Name must be unique.')
            else:
                income = Income(
                    name=normalized_name,
                    amount=form.amount.data,
                )
                db.session.add(income)
                db.session.commit()
                flash('Income added successfully.', 'success')
                return redirect(url_for('list_incomes'))
        is_partial = (
            request.args.get('partial') == '1'
            or request.headers.get('X-Requested-With') == 'XMLHttpRequest'
        )
        context = dict(
            form=form,
            title='Add New Income',
            is_add=True,
            in_modal=is_partial,
            form_action=url_for('new_income'),
        )
        if not is_partial:
            return redirect(url_for('list_incomes'))
        return render_template('incomes/_form_modal.html', **context)

    @app.route('/incomes/<int:item_id>/edit', methods=['GET', 'POST'])
    def edit_income(item_id: int):
        """Edit an existing income entry."""
        item = Income.query.get_or_404(item_id)
        form = IncomeForm(obj=item)
        if form.validate_on_submit():
            # Keep trimmed name unique while excluding the current record.
            normalized_name = form.name.data.strip() if form.name.data else ''
            conflict = Income.query.filter(
                Income.name == normalized_name,
                Income.id != item.id,
            ).first()
            if conflict:
                form.name.errors.append('Name must be unique.')
            else:
                item.name = normalized_name
                item.amount = form.amount.data
                db.session.commit()
                flash('Income updated successfully.', 'success')
                return redirect(url_for('list_incomes'))
        is_partial = (
            request.args.get('partial') == '1'
            or request.headers.get('X-Requested-With') == 'XMLHttpRequest'
        )
        context = dict(
            form=form,
            title='Edit Income',
            is_add=False,
            in_modal=is_partial,
            form_action=url_for('edit_income', item_id=item.id),
        )
        if not is_partial:
            return redirect(url_for('list_incomes'))
        return render_template('incomes/_form_modal.html', **context)

    @app.route('/incomes/<int:item_id>/delete', methods=['POST'])
    def delete_income(item_id: int):
        """Delete an income entry."""
        item = Income.query.get_or_404(item_id)
        db.session.delete(item)
        db.session.commit()
        flash('Income deleted.', 'info')
        return redirect(url_for('list_incomes'))

    # Expenditure routes.
    @app.route('/expenditures')
    def list_expenditures():
        """List expenditures with pagination and totals."""
        page = max(int(request.args.get('page', 1)), 1)
        per_page = 10
        query = Expenditure.query.order_by(Expenditure.created_at.desc())
        total_items = query.count()
        total_pages = max((total_items + per_page - 1) // per_page, 1)
        offset = (page - 1) * per_page
        items = query.offset(offset).limit(per_page).all()
        total_amount = sum(
            (e.amount for e in query.all()),
            Decimal('0'),
        )
        return render_template(
            'expenditures/list.html',
            items=items,
            total_amount=total_amount,
            page=page,
            total_pages=total_pages,
            total_items=total_items,
            per_page=per_page,
        )

    @app.route('/expenditures/new', methods=['GET', 'POST'])
    def new_expenditure():
        """Create a new expenditure entry via modal or redirect."""
        form = ExpenditureForm()
        if form.validate_on_submit():
            # Ensure trimmed name is unique before saving.
            normalized_name = form.name.data.strip() if form.name.data else ''
            if Expenditure.query.filter_by(name=normalized_name).first():
                form.name.errors.append('Name must be unique.')
            else:
                exp = Expenditure(
                    name=normalized_name,
                    amount=form.amount.data,
                )
                db.session.add(exp)
                db.session.commit()
                flash('Expenditure added successfully.', 'success')
                return redirect(url_for('list_expenditures'))
        is_partial = (
            request.args.get('partial') == '1'
            or request.headers.get('X-Requested-With') == 'XMLHttpRequest'
        )
        context = dict(
            form=form,
            title='Add New Expenditure',
            is_add=True,
            in_modal=is_partial,
            form_action=url_for('new_expenditure'),
        )
        if not is_partial:
            return redirect(url_for('list_expenditures'))
        return render_template('expenditures/_form_modal.html', **context)

    @app.route('/expenditures/<int:item_id>/edit', methods=['GET', 'POST'])
    def edit_expenditure(item_id: int):
        """Edit an existing expenditure entry."""
        item = Expenditure.query.get_or_404(item_id)
        form = ExpenditureForm(obj=item)
        if form.validate_on_submit():
            # Keep trimmed name unique while excluding the current record.
            normalized_name = form.name.data.strip() if form.name.data else ''
            conflict = Expenditure.query.filter(
                Expenditure.name == normalized_name,
                Expenditure.id != item.id,
            ).first()
            if conflict:
                form.name.errors.append('Name must be unique.')
            else:
                item.name = normalized_name
                item.amount = form.amount.data
                db.session.commit()
                flash('Expenditure updated successfully.', 'success')
                return redirect(url_for('list_expenditures'))
        is_partial = (
            request.args.get('partial') == '1'
            or request.headers.get('X-Requested-With') == 'XMLHttpRequest'
        )
        context = dict(
            form=form,
            title='Edit Expenditure',
            is_add=False,
            in_modal=is_partial,
            form_action=url_for('edit_expenditure', item_id=item.id),
        )
        if not is_partial:
            return redirect(url_for('list_expenditures'))
        return render_template('expenditures/_form_modal.html', **context)

    @app.route('/expenditures/<int:item_id>/delete', methods=['POST'])
    def delete_expenditure(item_id: int):
        """Delete an expenditure entry."""
        item = Expenditure.query.get_or_404(item_id)
        db.session.delete(item)
        db.session.commit()
        flash('Expenditure deleted.', 'info')
        return redirect(url_for('list_expenditures'))

    # Goal routes (single record).
    @app.route('/goal', methods=['GET', 'POST'])
    def manage_goal():
        """Display and manage the single savings goal."""
        goal = Goal.query.first()
        is_edit_mode = request.args.get('edit') == '1'
        form = GoalForm(obj=goal)
        form_valid = form.validate_on_submit()
        if form_valid:
            if goal is None:
                goal = Goal(
                    name=form.name.data or None,
                    target_amount=form.target_amount.data,
                )
                db.session.add(goal)
                flash('Goal created.', 'success')
            else:
                goal.name = form.name.data or None
                goal.target_amount = form.target_amount.data
                flash('Goal updated.', 'success')
            db.session.commit()
            return redirect(url_for('manage_goal'))

        # Calculate goal progress for display.
        total_income = sum(
            (i.amount for i in Income.query.all()),
            Decimal('0'),
        )
        total_expenditure = sum(
            (e.amount for e in Expenditure.query.all()),
            Decimal('0'),
        )
        balance = total_income - total_expenditure
        goal_progress = None
        goal_saved_amount = None
        goal_remaining_amount = None
        goal_percent = None
        if goal and goal.target_amount > 0:
            saved_raw = max(Decimal('0'), balance)
            goal_saved_amount = min(saved_raw, goal.target_amount)
            if balance < 0:
                goal_remaining_amount = goal.target_amount + abs(balance)
            else:
                goal_remaining_amount = max(
                    goal.target_amount - goal_saved_amount,
                    Decimal('0'),
                )
            ratio = (
                goal_saved_amount / goal.target_amount
                if goal.target_amount
                else Decimal('0')
            )
            goal_progress = max(Decimal('0'), min(Decimal('1'), ratio))
            _pct = goal_progress * 100
            goal_percent = _pct.quantize(
                Decimal('0.01'), rounding=ROUND_HALF_UP
            )

        show_form = (
            (goal is None)
            or is_edit_mode
            or (form.is_submitted() and not form_valid)
        )
        return render_template(
            'goal/manage.html',
            form=form,
            goal=goal,
            balance=balance,
            goal_progress=goal_progress,
            goal_saved_amount=goal_saved_amount,
            goal_remaining_amount=goal_remaining_amount,
            goal_percent=goal_percent,
            show_form=show_form,
            is_edit_mode=is_edit_mode,
        )

    @app.after_request
    def add_no_cache_headers(response):
        """Disable client/proxy caching for dynamic routes."""
        if request.endpoint != 'static':
            cache_value = (
                'no-store, no-cache, must-revalidate, max-age=0'
            )
            response.headers['Cache-Control'] = cache_value
            response.headers['Pragma'] = 'no-cache'
            response.headers['Expires'] = '0'
            response.headers.pop('ETag', None)
            response.headers.pop('Last-Modified', None)
        return response

    @app.route('/goal/delete', methods=['POST'])
    def delete_goal():
        """Delete the savings goal."""
        goal = Goal.query.first()
        if goal:
            db.session.delete(goal)
            db.session.commit()
            flash('Goal deleted.', 'info')
        return redirect(url_for('manage_goal'))


app = create_app()

if __name__ == '__main__':
    app.run(debug=True)
