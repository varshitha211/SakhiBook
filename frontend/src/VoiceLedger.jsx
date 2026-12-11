
import { useEffect, useRef, useState } from "react";
import {
  Mic,
  MicOff,
  FileText,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Save,
  Trash2,
  Volume2
} from "lucide-react";

const API = "http://127.0.0.1:8000";
const MEETING_ID = "MEETING-001";

function extractTransactions(transcript, members) {
  const sentences = transcript
    .split(/[.\n!?]+/)
    .map((sentence) => sentence.trim())
    .filter(Boolean);

  const extracted = [];

  for (const sentence of sentences) {
    const match = sentence.match(
      /^(.+?)\s+(deposited|paid|contributed|repaid)\s+(?:₹|Rs\.?\s*)?([\d,]+)\s*(?:rupees?)?(.*)$/i
    );

    if (!match) continue;

    const name = match[1].trim();
    const action = match[2].toLowerCase();
    const amount = Number(match[3].replace(/,/g, ""));
    const remainingText = match[4].toLowerCase();

    if (!name || !Number.isFinite(amount) || amount <= 0) continue;

    let transactionType = "";

    if (
      action === "repaid" ||
      remainingText.includes("loan") ||
      remainingText.includes("repayment")
    ) {
      transactionType = "loan_repayment";
    } else if (
      action === "deposited" ||
      action === "contributed" ||
      remainingText.includes("saving")
    ) {
      transactionType = "savings";
    }

    if (!transactionType) continue;

    const matchedMember = members.find(
      (member) => member.name.trim().toLowerCase() === name.toLowerCase()
    );

    extracted.push({
      id: `${Date.now()}-${extracted.length}`,
      name,
      memberId: matchedMember ? String(matchedMember.id) : "",
      transactionType,
      amount,
      approved: false,
      notes: "Extracted from meeting transcript"
    });
  }

  return extracted;
}

export default function VoiceLedger({
  members,
  onSaved,
  setError,
  setSuccess
}) {
  const [transcript, setTranscript] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [saving, setSaving] = useState(false);
  const [processed, setProcessed] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(true);
  const [language, setLanguage] = useState("en-IN");
  const [interimText, setInterimText] = useState("");

  const recognitionRef = useRef(null);

  useEffect(() => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setSpeechSupported(false);
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = language;

    recognition.onresult = (event) => {
      let finalText = "";
      let temporaryText = "";

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const text = event.results[i][0].transcript;

        if (event.results[i].isFinal) {
          finalText += text + " ";
        } else {
          temporaryText += text;
        }
      }

      if (finalText) {
        setTranscript((previous) =>
          previous ? `${previous.trim()} ${finalText}` : finalText
        );
        setProcessed(false);
        setSuggestions([]);
      }

      setInterimText(temporaryText);
    };

    recognition.onerror = (event) => {
      setIsListening(false);
      setInterimText("");

      if (event.error === "not-allowed") {
        setError("Microphone permission was denied. Allow microphone access in Chrome.");
      } else if (event.error === "no-speech") {
        setError("No speech was detected. Please try speaking again.");
      } else if (event.error !== "aborted") {
        setError(`Speech recognition error: ${event.error}`);
      }
    };

    recognition.onend = () => {
      setIsListening(false);
      setInterimText("");
    };

    recognitionRef.current = recognition;

    return () => {
      recognition.stop();
      recognitionRef.current = null;
    };
  }, [language, setError]);

  function startRecording() {
    if (!speechSupported || !recognitionRef.current) {
      setError("Speech recognition is not supported in this browser. Please use Google Chrome.");
      return;
    }

    setError("");
    setSuccess("");
    setProcessed(false);
    setSuggestions([]);

    try {
      recognitionRef.current.start();
      setIsListening(true);
    } catch {
      setError("Recording could not start. Please try again.");
    }
  }

  function stopRecording() {
    recognitionRef.current?.stop();
    setIsListening(false);
    setInterimText("");
  }

  function processTranscript() {
    setError("");
    setSuccess("");

    if (!transcript.trim()) {
      setError("Please record or enter a meeting transcript first.");
      return;
    }

    const results = extractTransactions(transcript, members);

    setSuggestions(results);
    setProcessed(true);

    if (results.length === 0) {
      setError(
        "No transactions were identified. Check the English sentence format shown below."
      );
    }
  }

  function updateSuggestion(id, changes) {
    setSuggestions((current) =>
      current.map((item) =>
        item.id === id ? { ...item, ...changes } : item
      )
    );
  }

  function removeSuggestion(id) {
    setSuggestions((current) =>
      current.filter((item) => item.id !== id)
    );
  }

  async function saveApproved() {
    const approved = suggestions.filter(
      (item) => item.approved && item.memberId
    );

    if (approved.length === 0) {
      setError("Approve at least one transaction and select its member.");
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      for (const item of approved) {
        const response = await fetch(`${API}/api/transactions`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            member_id: Number(item.memberId),
            transaction_type: item.transactionType,
            amount: Number(item.amount),
            meeting_id: MEETING_ID,
            notes: item.notes
          })
        });

        const result = await response.json();

        if (!response.ok) {
          throw new Error(
            result.detail ||
            `Could not save the transaction for ${item.name}.`
          );
        }
      }

      setSuggestions((current) =>
        current.filter((item) => !item.approved)
      );

      setSuccess(
        `${approved.length} approved transaction(s) saved successfully.`
      );

      await onSaved();
    } catch (err) {
      setError(err.message);
      await onSaved();
    } finally {
      setSaving(false);
    }
  }

  const approvedCount = suggestions.filter(
    (item) => item.approved && item.memberId
  ).length;

  return (
    <div className="voice-ledger-page">
      <section className="panel voice-intro">
        <div className="voice-icon">
          <Mic size={27} />
        </div>
        <div>
          <h3>SakhiBook Voice Ledger</h3>
          <p>
            Speak meeting contributions and turn the recognized words
            into suggested financial records.
          </p>
        </div>
      </section>

      <section className="panel transcript-panel">
        <div className="panel-heading">
          <div>
            <h3>Meeting Voice Recording</h3>
            <p>Choose a language and speak into your microphone.</p>
          </div>
          <FileText />
        </div>

        <label className="speech-language-label">
          Recognition language
        </label>

        <select
          className="speech-language"
          value={language}
          onChange={(e) => setLanguage(e.target.value)}
          disabled={isListening}
        >
          <option value="en-IN">English (India)</option>
          <option value="te-IN">Telugu (India)</option>
          <option value="hi-IN">Hindi (India)</option>
        </select>

        <div className="recording-controls">
          {!isListening ? (
            <button
              className="primary-btn record-btn"
              onClick={startRecording}
              disabled={!speechSupported}
            >
              <Mic size={18} />
              Start Recording
            </button>
          ) : (
            <button
              className="stop-record-btn"
              onClick={stopRecording}
            >
              <MicOff size={18} />
              Stop Recording
            </button>
          )}

          {isListening && (
            <span className="recording-indicator">
              <span className="recording-dot"></span>
              Listening...
            </span>
          )}
        </div>

        {!speechSupported && (
          <div className="review-notice">
            <AlertTriangle size={17} />
            Speech recognition is unavailable in this browser.
            Please use Google Chrome.
          </div>
        )}

        <label className="transcript-label">
          <FileText size={15} /> Recognized Transcript
        </label>

        <textarea
          className="transcript-input"
          value={transcript}
          onChange={(e) => {
            setTranscript(e.target.value);
            setProcessed(false);
            setSuggestions([]);
          }}
          placeholder="Your recognized speech will appear here. You can also type or correct the transcript."
          rows={7}
        />

        {interimText && (
          <div className="interim-text">
            <Volume2 size={14} />
            Hearing: {interimText}
          </div>
        )}

        <div className="transcript-actions">
          <button
            className="primary-btn"
            onClick={processTranscript}
            disabled={isListening}
          >
            <Sparkles size={17} />
            Extract Transactions
          </button>

          <button
            className="secondary-btn"
            onClick={() => {
              stopRecording();
              setTranscript("");
              setSuggestions([]);
              setProcessed(false);
              setError("");
              setSuccess("");
            }}
          >
            Clear
          </button>
        </div>

        <div className="transcript-example">
          <strong>Try saying this in English:</strong>
          <p>
            "Lakshmi deposited 500 rupees as savings.
            Lakshmi repaid 1000 rupees towards her loan."
          </p>
          <small>
            The current transaction extractor understands English
            sentence patterns. Telugu and Hindi recognition options
            are available, but their transaction extraction rules
            still need to be implemented.
          </small>
        </div>
      </section>

      {processed && (
        <section className="panel extracted-panel">
          <div className="panel-heading">
            <div>
              <h3>Extracted Transactions</h3>
              <p>
                {suggestions.length} suggestion(s) found.
                Review every detail before approving.
              </p>
            </div>
            <Sparkles />
          </div>

          {suggestions.length === 0 ? (
            <div className="empty-state">
              No transactions found. Check the transcript and try again.
            </div>
          ) : (
            <>
              <div className="review-notice">
                <AlertTriangle size={17} />
                These are suggestions, not verified financial records.
              </div>

              <div className="suggestion-list">
                {suggestions.map((item) => (
                  <div className="suggestion-card" key={item.id}>
                    <div className="suggestion-top">
                      <div>
                        <strong>{item.name}</strong>
                        <small>
                          {item.transactionType === "savings"
                            ? "Savings"
                            : "Loan Repayment"}
                        </small>
                      </div>

                      <strong className="suggestion-amount">
                        ₹{item.amount.toLocaleString("en-IN")}
                      </strong>
                    </div>

                    <label>Match to registered member</label>

                    <select
                      value={item.memberId}
                      onChange={(e) =>
                        updateSuggestion(item.id, {
                          memberId: e.target.value
                        })
                      }
                    >
                      <option value="">Select member</option>
                      {members.map((member) => (
                        <option key={member.id} value={member.id}>
                          {member.name}
                        </option>
                      ))}
                    </select>

                    <div className="suggestion-actions">
                      <label className="approve-label">
                        <input
                          type="checkbox"
                          checked={item.approved}
                          onChange={(e) =>
                            updateSuggestion(item.id, {
                              approved: e.target.checked
                            })
                          }
                        />
                        Approve this transaction
                      </label>

                      <button
                        className="remove-suggestion"
                        onClick={() => removeSuggestion(item.id)}
                      >
                        <Trash2 size={16} /> Remove
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="save-extracted">
                <span>
                  {approvedCount} approved and ready to save
                </span>
                <button
                  className="primary-btn"
                  onClick={saveApproved}
                  disabled={saving || approvedCount === 0}
                >
                  <Save size={17} />
                  {saving ? "Saving..." : "Save Approved Transactions"}
                </button>
              </div>
            </>
          )}
        </section>
      )}
    </div>
  );
}
