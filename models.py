"""Database models for Budget Tracker."""

from datetime import datetime
from decimal import Decimal

from flask_sqlalchemy import SQLAlchemy
from sqlalchemy import Numeric


db = SQLAlchemy()


class Income(db.Model):
    """Income entry with unique name, amount, and timestamp."""

    __tablename__ = 'incomes'

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(60), unique=True, nullable=False)
    amount = db.Column(
        Numeric(12, 2),
        nullable=False,
        default=Decimal('0.00'),
    )
    created_at = db.Column(
        db.DateTime,
        nullable=False,
        default=datetime.utcnow,
    )


class Expenditure(db.Model):
    """Expenditure entry with unique name, amount, and timestamp."""

    __tablename__ = 'expenditures'

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(60), unique=True, nullable=False)
    amount = db.Column(
        Numeric(12, 2),
        nullable=False,
        default=Decimal('0.00'),
    )
    created_at = db.Column(
        db.DateTime,
        nullable=False,
        default=datetime.utcnow,
    )


class Goal(db.Model):
    """Single savings goal with optional name and target amount."""

    __tablename__ = 'goals'

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(60), nullable=True)
    target_amount = db.Column(
        Numeric(12, 2),
        nullable=False,
    )
    created_at = db.Column(
        db.DateTime,
        nullable=False,
        default=datetime.utcnow,
    )
