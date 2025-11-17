from decimal import Decimal
from flask_wtf import FlaskForm
from wtforms import StringField, DecimalField, SubmitField
from wtforms.validators import DataRequired, NumberRange, Length, Optional


def strip_or_none(value):
    if value is None:
        return value
    stripped = value.strip()
    return stripped or ''


class IncomeForm(FlaskForm):
    name = StringField('Income name', filters=[strip_or_none], validators=[DataRequired(), Length(max=60)])
    amount = DecimalField(
        'Amount (£)', places=2, rounding=None, validators=[DataRequired(), NumberRange(min=Decimal('0.01'))]
    )
    submit = SubmitField('Save')


class ExpenditureForm(FlaskForm):
    name = StringField('Expense name', filters=[strip_or_none], validators=[DataRequired(), Length(max=60)])
    amount = DecimalField(
        'Amount (£)', places=2, rounding=None, validators=[DataRequired(), NumberRange(min=Decimal('0.01'))]
    )
    submit = SubmitField('Save')


class GoalForm(FlaskForm):
    name = StringField('Goal name (optional)', filters=[strip_or_none], validators=[Optional(), Length(max=60)])
    target_amount = DecimalField(
        'Target amount', places=2, rounding=None, validators=[DataRequired(), NumberRange(min=Decimal('0.01'))]
    )
    submit = SubmitField('Save')
