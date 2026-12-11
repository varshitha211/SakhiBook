
import { useEffect, useState } from "react";
import VoiceLedger from "./VoiceLedger";
import {
  LayoutDashboard,
  Users,
  ReceiptText,
  ShieldCheck,
  Wallet,
  HandCoins,
  RefreshCw,
  Plus,
  Search,
  X,
  CheckCircle2,
  AlertTriangle,
  Mic
} from "lucide-react";
import "./App.css";

const API = "http://127.0.0.1:8000";
const MEETING_ID = "MEETING-001";

function money(value) {
  return "₹" + Number(value || 0).toLocaleString("en-IN");
}

function App() {
  const [page, setPage] = useState("Dashboard");
  const [members, setMembers] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [search, setSearch] = useState("");

  // Member form
  const [showMemberForm, setShowMemberForm] = useState(false);
  const [memberName, setMemberName] = useState("");
  const [phone, setPhone] = useState("");
  const [groupName, setGroupName] = useState("Sakhi SHG");
  const [savingMember, setSavingMember] = useState(false);

  // Transaction form
  const [showTransactionForm, setShowTransactionForm] = useState(false);
  const [transactionMember, setTransactionMember] = useState("");
  const [transactionType, setTransactionType] = useState("savings");
  const [transactionAmount, setTransactionAmount] = useState("");
  const [transactionNotes, setTransactionNotes] = useState("");
  const [savingTransaction, setSavingTransaction] = useState(false);

  // Meeting verification
  const [cashCollected, setCashCollected] = useState("2000");
  const [verification, setVerification] = useState(null);
  const [checking, setChecking] = useState(false);

  async function loadData() {
    setLoading(true);
    setError("");

    try {
      const [memberResponse, transactionResponse] = await Promise.all([
        fetch(`${API}/api/members`),
        fetch(`${API}/api/transactions?meeting_id=${MEETING_ID}`)
      ]);

      if (!memberResponse.ok || !transactionResponse.ok) {
        throw new Error("Could not load data from the backend.");
      }

      const memberData = await memberResponse.json();
      const transactionData = await transactionResponse.json();

      setMembers(memberData);
      setTransactions(transactionData);
    } catch (err) {
      setError(err.message || "Backend connection failed.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  // Register a member
  async function addMember(event) {
    event.preventDefault();
    setSavingMember(true);
    setError("");
    setSuccess("");

    try {
      const response = await fetch(`${API}/api/members`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: memberName.trim(),
          phone: phone.trim() || null,
          group_name: groupName.trim() || "Sakhi SHG"
        })
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.detail || "Unable to register member.");
      }

      setMemberName("");
      setPhone("");
      setGroupName("Sakhi SHG");
      setShowMemberForm(false);
      setSuccess(`${result.name} was registered successfully.`);

      await loadData();
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingMember(false);
    }
  }

  // Record a transaction
  async function addTransaction(event) {
    event.preventDefault();

    if (
      !transactionMember ||
      !transactionAmount ||
      Number(transactionAmount) <= 0
    ) {
      setError("Please select a member and enter a valid amount.");
      return;
    }

    setSavingTransaction(true);
    setError("");
    setSuccess("");

    try {
      const response = await fetch(`${API}/api/transactions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          member_id: Number(transactionMember),
          transaction_type: transactionType,
          amount: Number(transactionAmount),
          meeting_id: MEETING_ID,
          notes: transactionNotes.trim() || null
        })
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.detail || "Unable to save transaction.");
      }

      setTransactionMember("");
      setTransactionType("savings");
      setTransactionAmount("");
      setTransactionNotes("");
      setShowTransactionForm(false);
      setVerification(null);
      setSuccess("Transaction recorded successfully.");

      await loadData();
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingTransaction(false);
    }
  }

  // Verify meeting cash
  async function verifyMeeting(event) {
    event.preventDefault();
    setChecking(true);
    setVerification(null);
    setError("");
    setSuccess("");

    try {
      const response = await fetch(
        `${API}/api/verification?meeting_id=${MEETING_ID}&cash_collected=${Number(cashCollected)}`
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.detail || "Verification failed.");
      }

      setVerification(result);
    } catch (err) {
      setError(err.message);
    } finally {
      setChecking(false);
    }
  }

  // Dashboard calculations
  const savings = transactions
    .filter((t) => t.transaction_type === "savings")
    .reduce((sum, t) => sum + Number(t.amount), 0);

  const repayments = transactions
    .filter((t) => t.transaction_type === "loan_repayment")
    .reduce((sum, t) => sum + Number(t.amount), 0);

  const filteredMembers = members.filter((member) =>
    `${member.name} ${member.phone || ""} ${member.group_name || ""}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  function navigate(item) {
    setPage(item);
    setError("");
    setSuccess("");
  }

  const navItems = [
    { label: "Dashboard", icon: LayoutDashboard },
    { label: "Members", icon: Users },
    { label: "Transactions", icon: ReceiptText },
    { label: "Voice Ledger", icon: Mic },
    { label: "Verification", icon: ShieldCheck }
  ];

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">
            <Wallet size={23} />
          </div>
          <div>
            <h2>SakhiBook</h2>
            <span>SHG FINANCIAL SYSTEM</span>
          </div>
        </div>

        <p className="nav-heading">WORKSPACE</p>

        <nav>
          {navItems.map(({ label, icon: Icon }) => (
            <button
              key={label}
              className={`nav-link ${page === label ? "active" : ""}`}
              onClick={() => navigate(label)}
            >
              <Icon size={17} />
              {label}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <span className="online-dot"></span>
          Local Backend Connected
          <small>FastAPI · SQLite</small>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div>
            <h2>{page === "Dashboard" ? "SHG Dashboard" : page}</h2>
            <p>
              {page === "Dashboard" && "Welcome to your financial overview"}
              {page === "Members" && "Manage your Self Help Group members"}
              {page === "Transactions" && "View and record financial activities"}
              {page === "Verification" && "Check meeting cash and transaction records"}
              {page === "Voice Ledger" && "Convert meeting notes into financial records"}
            </p>
          </div>

          <button className="refresh-btn" onClick={loadData}>
            <RefreshCw size={15} /> Refresh
          </button>
        </header>

        {error && (
          <div className="alert error">
            <AlertTriangle size={17} /> {error}
          </div>
        )}

        {success && (
          <div className="alert success">
            <CheckCircle2 size={17} /> {success}
          </div>
        )}

        {loading ? (
          <div className="loading">Loading SakhiBook data...</div>
        ) : (
          <>
            {/* DASHBOARD */}
            {page === "Dashboard" && (
              <>
                <section className="hero-banner">
                  <div>
                    <span>SELF HELP GROUP MANAGEMENT</span>
                    <h1>Every contribution counts.</h1>
                    <p>
                      Manage savings, repayments and verified financial records.
                    </p>
                  </div>
                  <Wallet size={42} />
                </section>

                <section className="stats-grid">
                  <Stat
                    icon={<Users />}
                    label="Total Members"
                    value={members.length}
                  />
                  <Stat
                    icon={<Wallet />}
                    label="Total Savings"
                    value={money(savings)}
                  />
                  <Stat
                    icon={<HandCoins />}
                    label="Loan Repayments"
                    value={money(repayments)}
                  />
                  <Stat
                    icon={<ReceiptText />}
                    label="Transactions"
                    value={transactions.length}
                  />
                </section>

                <div className="dashboard-grid">
                  <section className="panel">
                    <div className="panel-heading">
                      <div>
                        <h3>Recent Transactions</h3>
                        <p>Recorded SHG financial activities</p>
                      </div>
                      <ReceiptText />
                    </div>

                    <TransactionTable
                      transactions={transactions.slice().reverse().slice(0, 5)}
                      members={members}
                    />
                  </section>

                  <section className="panel">
                    <div className="panel-heading">
                      <div>
                        <h3>Meeting Verification</h3>
                        <p>{MEETING_ID}</p>
                      </div>
                      <ShieldCheck />
                    </div>

                    <form onSubmit={verifyMeeting} className="verify-form">
                      <label>Actual cash collected (₹)</label>
                      <input
                        type="number"
                        min="0"
                        step="1"
                        value={cashCollected}
                        onChange={(e) => setCashCollected(e.target.value)}
                        required
                      />

                      <button className="primary-btn" disabled={checking}>
                        <ShieldCheck size={16} />
                        {checking ? "Checking..." : "Verify Meeting"}
                      </button>
                    </form>

                    {verification && (
                      <VerificationResult result={verification} />
                    )}
                  </section>
                </div>

                <section className="panel">
                  <div className="panel-heading">
                    <div>
                      <h3>Registered SHG Members</h3>
                      <p>Member information from local database</p>
                    </div>
                    <Users />
                  </div>

                  <MemberList members={members.slice(0, 5)} />

                  <button
                    className="text-btn"
                    onClick={() => navigate("Members")}
                  >
                    View all members →
                  </button>
                </section>
              </>
            )}

            {/* MEMBERS */}
            {page === "Members" && (
              <section className="panel page-panel">
                <div className="page-toolbar">
                  <div>
                    <h3>Registered Members</h3>
                    <p>{members.length} members registered in your SHG</p>
                  </div>

                  <button
                    className="primary-btn add-btn"
                    onClick={() => setShowMemberForm(true)}
                  >
                    <Plus size={17} /> Add Member
                  </button>
                </div>

                <div className="search-box">
                  <Search size={17} />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search by name, phone or group..."
                  />
                </div>

                {filteredMembers.length ? (
                  <MemberList members={filteredMembers} showPhone />
                ) : (
                  <div className="empty-state">
                    No members found. Add a new member to get started.
                  </div>
                )}
              </section>
            )}

            {/* TRANSACTIONS */}
            {page === "Transactions" && (
              <section className="panel page-panel">
                <div className="page-toolbar">
                  <div>
                    <h3>All Transactions</h3>
                    <p>{transactions.length} recorded transactions</p>
                  </div>

                  <button
                    className="primary-btn add-btn"
                    onClick={() => setShowTransactionForm(true)}
                    disabled={members.length === 0}
                  >
                    <Plus size={17} /> Add Transaction
                  </button>
                </div>

                <TransactionTable
                  transactions={transactions.slice().reverse()}
                  members={members}
                />

                {members.length === 0 && (
                  <p className="note">
                    Register a member before recording a transaction.
                  </p>
                )}
              </section>
            )}
             {page === "Voice Ledger" && (
  <VoiceLedger
    members={members}
    onSaved={loadData}
    setError={setError}
    setSuccess={setSuccess}
  />
)}
            {/* VERIFICATION */}
            {page === "Verification" && (
              <section className="panel page-panel verification-page">
                <div className="panel-heading">
                  <div>
                    <h3>Meeting Verification</h3>
                    <p>Compare physical cash with recorded transactions.</p>
                  </div>
                  <ShieldCheck />
                </div>

                <form onSubmit={verifyMeeting} className="verify-form">
                  <label>Meeting ID</label>
                  <input value={MEETING_ID} readOnly />

                  <label>Actual cash collected (₹)</label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={cashCollected}
                    onChange={(e) => setCashCollected(e.target.value)}
                    required
                  />

                  <button className="primary-btn" disabled={checking}>
                    <ShieldCheck size={16} />
                    {checking ? "Checking..." : "Verify Meeting"}
                  </button>
                </form>

                {verification && (
                  <VerificationResult result={verification} />
                )}

                <p className="note">
                  A discrepancy requires human review. This check does not
                  independently verify physical cash.
                </p>
              </section>
            )}
          </>
        )}

        {/* ADD TRANSACTION POPUP */}
        {showTransactionForm && (
          <div
            className="modal-backdrop"
            onClick={() => setShowTransactionForm(false)}
          >
            <section className="modal" onClick={(e) => e.stopPropagation()}>
              <div className="modal-heading">
                <div>
                  <h3>Record New Transaction</h3>
                  <p>Enter the SHG member's financial activity.</p>
                </div>

                <button
                  type="button"
                  className="close-btn"
                  onClick={() => setShowTransactionForm(false)}
                >
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={addTransaction} className="member-form">
                <label>Select Member *</label>
                <select
                  value={transactionMember}
                  onChange={(e) => setTransactionMember(e.target.value)}
                  required
                >
                  <option value="">Choose a member</option>
                  {members.map((member) => (
                    <option key={member.id} value={member.id}>
                      {member.name}
                    </option>
                  ))}
                </select>

                <label>Transaction Type *</label>
                <select
                  value={transactionType}
                  onChange={(e) => setTransactionType(e.target.value)}
                  required
                >
                  <option value="savings">Savings</option>
                  <option value="loan_repayment">Loan Repayment</option>
                </select>

                <label>Amount (₹) *</label>
                <input
                  type="number"
                  min="1"
                  step="1"
                  value={transactionAmount}
                  onChange={(e) => setTransactionAmount(e.target.value)}
                  placeholder="Enter amount"
                  required
                />

                <label>Notes (Optional)</label>
                <input
                  value={transactionNotes}
                  onChange={(e) => setTransactionNotes(e.target.value)}
                  placeholder="Add a short description"
                />

                <div className="modal-actions">
                  <button
                    type="button"
                    className="secondary-btn"
                    onClick={() => setShowTransactionForm(false)}
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    className="primary-btn"
                    disabled={savingTransaction}
                  >
                    {savingTransaction ? "Saving..." : "Save Transaction"}
                  </button>
                </div>
              </form>
            </section>
          </div>
        )}

        {/* ADD MEMBER POPUP */}
        {showMemberForm && (
          <div
            className="modal-backdrop"
            onClick={() => setShowMemberForm(false)}
          >
            <section className="modal" onClick={(e) => e.stopPropagation()}>
              <div className="modal-heading">
                <div>
                  <h3>Add New Member</h3>
                  <p>Enter the member's details below.</p>
                </div>

                <button
                  type="button"
                  className="close-btn"
                  onClick={() => setShowMemberForm(false)}
                >
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={addMember} className="member-form">
                <label>Member Name *</label>
                <input
                  value={memberName}
                  onChange={(e) => setMemberName(e.target.value)}
                  placeholder="Enter full name"
                  required
                />

                <label>Phone Number</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Enter phone number"
                />

                <label>SHG Name *</label>
                <input
                  value={groupName}
                  onChange={(e) => setGroupName(e.target.value)}
                  required
                />

                <div className="modal-actions">
                  <button
                    type="button"
                    className="secondary-btn"
                    onClick={() => setShowMemberForm(false)}
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    className="primary-btn"
                    disabled={savingMember}
                  >
                    {savingMember ? "Saving..." : "Save Member"}
                  </button>
                </div>
              </form>
            </section>
          </div>
        )}

        <footer className="footer">
          SAKHIBOOK · Offline SHG Financial Management Prototype
        </footer>
      </main>
    </div>
  );
}

// Dashboard statistic card
function Stat({ icon, label, value }) {
  return (
    <div className="stat-card">
      <div className="stat-icon">{icon}</div>
      <p>{label}</p>
      <strong>{value}</strong>
    </div>
  );
}

// Member list
function MemberList({ members, showPhone = false }) {
  if (!members.length) {
    return <div className="empty-state">No members registered yet.</div>;
  }

  return (
    <div className="member-list">
      {members.map((member) => (
        <div className="member-row" key={member.id}>
          <div className="avatar">
            {member.name?.charAt(0).toUpperCase()}
          </div>

          <div className="member-info">
            <strong>{member.name}</strong>
            <small>{member.group_name || "Sakhi SHG"}</small>
            {showPhone && member.phone && (
              <small>Phone: {member.phone}</small>
            )}
          </div>

          <span className="member-id">ID: {member.id}</span>
        </div>
      ))}
    </div>
  );
}

// Transaction table
function TransactionTable({ transactions, members }) {
  if (!transactions.length) {
    return <div className="empty-state">No transactions recorded yet.</div>;
  }

  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Member</th>
            <th>Transaction</th>
            <th>Amount</th>
            <th>Date</th>
          </tr>
        </thead>

        <tbody>
          {transactions.map((t) => {
            const member = members.find((m) => m.id === t.member_id);

            return (
              <tr key={t.id}>
                <td>{member?.name || `Member #${t.member_id}`}</td>
                <td>
                  <span className="type-tag">
                    {t.transaction_type?.replace("_", " ")}
                  </span>
                </td>
                <td><strong>{money(t.amount)}</strong></td>
                <td>{t.transaction_date}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

// Verification result
function VerificationResult({ result }) {
  const matched = result.status === "matched";

  return (
    <div className={`verification-result ${matched ? "matched" : "mismatch"}`}>
      <div className="result-title">
        {matched ? (
          <CheckCircle2 size={19} />
        ) : (
          <AlertTriangle size={19} />
        )}
        <strong>
          {matched ? "Amounts Matched" : "Verification Required"}
        </strong>
      </div>

      <p>
        Cash collected: <strong>{money(result.cash_collected)}</strong>
      </p>
      <p>
        Recorded total: <strong>{money(result.recorded_total)}</strong>
      </p>
      <p>
        Difference: <strong>{money(result.difference)}</strong>
      </p>
      <small>{result.message}</small>
    </div>
  );
}

export default App;
