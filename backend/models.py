
from datetime import date

from sqlalchemy import Column, Integer, String, Date, ForeignKey
from database import Base


class Member(Base):
    __tablename__ = "members"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False, index=True)
    phone = Column(String, nullable=True)
    group_name = Column(
        String,
        default="SakhiBook SHG",
        nullable=False
    )


class Transaction(Base):
    __tablename__ = "transactions"

    id = Column(Integer, primary_key=True, index=True)

    member_id = Column(
        Integer,
        ForeignKey("members.id"),
        nullable=False
    )

    transaction_type = Column(String, nullable=False)
    amount = Column(Integer, nullable=False)

    meeting_id = Column(
        String,
        default="MEETING-001",
        nullable=False,
        index=True
    )

    transaction_date = Column(
        Date,
        default=date.today,
        nullable=False
    )

    notes = Column(String, nullable=True)
