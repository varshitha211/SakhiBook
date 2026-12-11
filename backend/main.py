
from datetime import date
from typing import Literal

from fastapi import FastAPI, Depends, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from sqlalchemy import func
from pydantic import BaseModel, ConfigDict, Field

from database import engine, Base, get_db
from models import Member, Transaction


# Create database tables
Base.metadata.create_all(bind=engine)


app = FastAPI(
    title="SakhiBook API",
    description="Offline SHG Voice Ledger Backend",
    version="1.0.0"
)


# Frontend connection
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# -----------------------------
# PYDANTIC SCHEMAS
# -----------------------------

class MemberCreate(BaseModel):
    name: str
    phone: str | None = None
    group_name: str = "SakhiBook SHG"


class MemberResponse(BaseModel):
    id: int
    name: str
    phone: str | None
    group_name: str

    model_config = ConfigDict(from_attributes=True)


class TransactionCreate(BaseModel):
    member_id: int
    transaction_type: Literal["savings", "loan_repayment"]
    amount: int = Field(gt=0)
    meeting_id: str = "MEETING-001"
    transaction_date: date | None = None
    notes: str | None = None


class TransactionResponse(BaseModel):
    id: int
    member_id: int
    transaction_type: str
    amount: int
    meeting_id: str
    transaction_date: date
    notes: str | None

    model_config = ConfigDict(from_attributes=True)


# -----------------------------
# BASIC ROUTES
# -----------------------------

@app.get("/")
def home():
    return {
        "message": "Welcome to SakhiBook API",
        "status": "Running"
    }


@app.get("/api/health")
def health_check():
    return {
        "status": "healthy",
        "application": "SakhiBook",
        "backend": "FastAPI"
    }


# -----------------------------
# MEMBER MANAGEMENT
# -----------------------------

@app.post("/api/members", response_model=MemberResponse)
def add_member(
    member: MemberCreate,
    db: Session = Depends(get_db)
):
    if not member.name.strip():
        raise HTTPException(
            status_code=400,
            detail="Member name cannot be empty"
        )

    existing = db.query(Member).filter(
        Member.name == member.name.strip(),
        Member.group_name == member.group_name
    ).first()

    if existing:
        raise HTTPException(
            status_code=409,
            detail="Member already exists in this group"
        )

    new_member = Member(
        name=member.name.strip(),
        phone=member.phone,
        group_name=member.group_name
    )

    db.add(new_member)
    db.commit()
    db.refresh(new_member)

    return new_member


@app.get("/api/members", response_model=list[MemberResponse])
def get_members(db: Session = Depends(get_db)):
    return db.query(Member).order_by(Member.id).all()


# -----------------------------
# TRANSACTION MANAGEMENT
# -----------------------------

@app.post(
    "/api/transactions",
    response_model=TransactionResponse
)
def add_transaction(
    transaction: TransactionCreate,
    db: Session = Depends(get_db)
):
    # Check whether member exists
    member = db.query(Member).filter(
        Member.id == transaction.member_id
    ).first()

    if not member:
        raise HTTPException(
            status_code=404,
            detail="Member not found"
        )

    transaction_date = (
        transaction.transaction_date or date.today()
    )

    # Check for a possible duplicate
    existing = db.query(Transaction).filter(
        Transaction.member_id == transaction.member_id,
        Transaction.transaction_type == transaction.transaction_type,
        Transaction.amount == transaction.amount,
        Transaction.meeting_id == transaction.meeting_id,
        Transaction.transaction_date == transaction_date
    ).first()

    if existing:
        raise HTTPException(
            status_code=409,
            detail="Possible duplicate transaction. Please verify."
        )

    new_transaction = Transaction(
        member_id=transaction.member_id,
        transaction_type=transaction.transaction_type,
        amount=transaction.amount,
        meeting_id=transaction.meeting_id,
        transaction_date=transaction_date,
        notes=transaction.notes
    )

    db.add(new_transaction)
    db.commit()
    db.refresh(new_transaction)

    return new_transaction


# Get all transactions
@app.get(
    "/api/transactions",
    response_model=list[TransactionResponse]
)
def get_transactions(
    meeting_id: str | None = None,
    db: Session = Depends(get_db)
):
    query = db.query(Transaction)

    if meeting_id:
        query = query.filter(
            Transaction.meeting_id == meeting_id
        )

    return query.order_by(Transaction.id).all()


# Get transactions of a particular member
@app.get(
    "/api/members/{member_id}/transactions",
    response_model=list[TransactionResponse]
)
def get_member_transactions(
    member_id: int,
    db: Session = Depends(get_db)
):
    member = db.query(Member).filter(
        Member.id == member_id
    ).first()

    if not member:
        raise HTTPException(
            status_code=404,
            detail="Member not found"
        )

    return db.query(Transaction).filter(
        Transaction.member_id == member_id
    ).order_by(Transaction.id).all()


# -----------------------------
# FINANCIAL VERIFICATION
# -----------------------------

@app.get("/api/verification")
def verify_meeting(
    meeting_id: str = "MEETING-001",
    cash_collected: int = Query(ge=0),
    db: Session = Depends(get_db)
):
    total = db.query(
        func.coalesce(func.sum(Transaction.amount), 0)
    ).filter(
        Transaction.meeting_id == meeting_id
    ).scalar()

    difference = cash_collected - total

    return {
        "meeting_id": meeting_id,
        "cash_collected": cash_collected,
        "recorded_total": total,
        "difference": difference,
        "status": (
            "matched" if difference == 0
            else "verification_required"
        ),
        "message": (
            "Cash and recorded transactions match."
            if difference == 0
            else "Discrepancy detected. Human verification required."
        )
    }
