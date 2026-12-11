# SakhiBook – SHG Voice Ledger

**An Offline-First, On-Device Voice Ledger for Women's Self-Help Groups**

SakhiBook is a digital bookkeeping solution designed to simplify financial record-keeping for Women's Self-Help Groups (SHGs). It aims to convert meeting conversations into structured financial transactions, verify records, and maintain transparent member-wise financial histories.

The project focuses on making bookkeeping more accessible for women in rural communities through voice-based interaction, automated transaction extraction, and simple verification.

## Problem Statement

Many Women's Self-Help Groups maintain financial records manually in notebooks. This process can be time-consuming and may lead to errors, missing entries, and difficulties in maintaining transparent financial histories.

SakhiBook aims to reduce these challenges by providing a voice-assisted digital ledger that helps capture, organize, and verify SHG meeting transactions.

## Key Features

- **Voice-Based Transaction Capture:** Capture meeting conversations using speech recognition.
- **Transaction Extraction:** Identify transaction details such as member name, amount, and transaction type from spoken statements.
- **Member Management:** Register and maintain SHG member information.
- **Human Verification:** Allow users to review and approve extracted transactions before saving.
- **Digital Ledger:** Store savings contributions and loan repayments in a structured database.
- **Transaction History:** View member-wise and meeting-wise financial records.
- **Financial Verification:** Compare recorded transactions with manually entered cash collections and identify discrepancies.
- **Dashboard:** Display savings, loan repayments, and transaction statistics.

## Technology Stack

### Frontend
- React.js
- Vite
- JavaScript
- CSS
- Lucide React

### Backend
- Python
- FastAPI
- SQLAlchemy

### Database
- SQLite

### Speech Processing
- Browser Speech Recognition API

## System Architecture

1. **Voice Input:** The user records SHG meeting conversations.
2. **Speech-to-Text:** Speech recognition converts spoken input into text.
3. **Transaction Extraction:** Rule-based logic identifies transaction details.
4. **Member Matching:** Extracted names are matched with registered SHG members.
5. **Human Review:** Users review and approve the extracted transactions.
6. **Database Storage:** Approved transactions are stored in SQLite.
7. **Verification:** The system compares recorded amounts with manually entered cash collections.
8. **Dashboard:** Financial summaries and transaction records are displayed.

## Project Structure

```text
SakhiBook/
│
├── frontend/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── App.css
│   │   ├── index.css
│   │   └── VoiceLedger.jsx
│   └── package.json
│
├── backend/
│   ├── main.py
│   ├── database.py
│   ├── models.py
│   └── sakhibook.db
│
└── README.md
```

## Getting Started

### Prerequisites

Install the following:

- Node.js and npm
- Python 3.10 or later
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/varshitha211/SakhiBook.git
cd SakhiBook
```

### 2. Set Up the Backend

Open a terminal:

```bash
cd backend
python -m venv venv
```

Activate the virtual environment.

**Windows:**

```bash
venv\Scripts\activate
```

Install dependencies:

```bash
pip install fastapi uvicorn sqlalchemy
```

Start the backend server:

```bash
uvicorn main:app --reload
```

Backend runs at:

```text
http://127.0.0.1:8000
```

API documentation:

```text
http://127.0.0.1:8000/docs
```

### 3. Set Up the Frontend

Open another terminal:

```bash
cd frontend
npm install
```

Start the development server:

```bash
npm run dev
```

Open the application:

```text
http://localhost:5173
```

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/members` | Register a new member |
| GET | `/api/members` | Retrieve all members |
| POST | `/api/transactions` | Add a transaction |
| GET | `/api/transactions` | Retrieve transactions |
| GET | `/api/members/{member_id}/transactions` | Retrieve member transaction history |
| GET | `/api/verification` | Verify meeting financial records |

## Future Enhancements

- Integrate quantized Whisper models for offline speech recognition.
- Support Telugu, Hindi, and other regional languages for transaction extraction.
- Integrate lightweight on-device language models for improved transaction understanding.
- Add consent-based recording and stronger local data privacy controls.
- Generate downloadable member-wise financial reports.
- Provide QR-based access to verified member transaction histories.
- Explore verifiable financial histories that may help SHG members demonstrate their repayment and savings records.

## Important Note

The current prototype uses browser-based speech recognition and rule-based transaction extraction. Offline Whisper-based processing and multilingual transaction understanding are planned enhancements.

The financial history generated by SakhiBook is an informational record, not an official credit score or a guarantee of loan approval.

## Team ZENITH

Developed as part of **ACM-W India NariYukti Hackathon – Round 2**.

**Institution:** Vishnu Institute of Technology, Bhimavaram

| Team Member | Role |
|---|---|
| Amara Krupa Varshitha | Team Lead – Speech and Extraction Pipeline |
| Ankamreddy Renuka | Verifier Logic and Evaluation |
| Kambala Kusuma Sai Sri | Application Development and UI |

**Faculty Mentor:** Mr. K. J. S. Upendra

---

*Building accessible, transparent, and reliable financial record-keeping for Women's Self-Help Groups.*
