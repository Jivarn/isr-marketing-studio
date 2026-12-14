"use client";

import { useEffect, useState, useRef } from "react";
import Image from "next/image";
import {
  BarChart3,
  Sparkles,
  CalendarDays,
  Check,
  Clock3,
  FileText,
  LayoutDashboard,
  Menu,
  MoreHorizontal,
  PenLine,
  Plus,
  Search,
  Settings2,
  ShieldCheck,
  X,
  ArrowUpRight,
} from "lucide-react";
import {
  states,
  transitions,
  formatDate,
  type Post,
  type Stage,
} from "./workflow";
const nav = [
  { name: "Overview", icon: LayoutDashboard },
  { name: "Content", icon: FileText },
  { name: "Calendar", icon: CalendarDays },
  { name: "Analytics", icon: BarChart3 },
];

const blank = { title: "", copy: "", tag: "" };
const intro = {
  title: "Introducing ISR Solutions",
  copy: "Your business. Made simpler. We build practical digital solutions that help businesses reduce admin, unlock clearer reporting, and move forward.",
  tag: "Brand introduction",
};

async function request(body?: object) {
  const response = await fetch("/api/studio", {
    method: body ? "POST" : "GET",
    cache: "no-store",
    headers: { "X-Studio": "local", "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const value = await response.json();
  if (!response.ok) throw new Error(value.error);
  return value;
}

export default function Home() {
  const [section, setSection] = useState("Overview");
  const [posts, setPosts] = useState<Post[]>([]);
  const [current, setCurrent] = useState<Post | null>(null);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(blank);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("Active");
  const [menu, setMenu] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [when, setWhen] = useState("");
  const [note, setNote] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [copied, setCopied] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const open = editing || !!current;
  useEffect(() => {
    if (open) dialog.current?.showModal();
    else dialog.current?.close();
  }, [open]);
  useEffect(() => {
    let active = true;
    request()
      .then((data) => {
        if (active) setPosts(data);
      })
      .catch((e) => {
        if (active) setError(e.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);
  function close() {
    setCurrent(null);
    setEditing(false);
    setNote("");
    setConfirmed(false);
    setWhen("");
    setError("");
    setCopied(false);
  }
  function create(template = blank) {
    close();
    setDraft(template);
    setEditing(true);
  }
  const scheduled = posts
    .filter((p) => p.status === "Scheduled")
    .sort((a, b) => a.scheduled!.localeCompare(b.scheduled!));
  const visible =
    section === "Calendar"
      ? scheduled
      : posts.filter(
          (p) =>
            (filter === "Active"
              ? p.status !== "Archived"
              : p.status === filter) &&
            [p.title, p.copy, p.tag]
              .join(" ")
              .toLowerCase()
              .includes(search.trim().toLowerCase()),
        );
  const count = (stage: Stage) =>
    posts.filter((p) => p.status === stage).length;
  async function save(status?: Stage) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const data = status
        ? {
            action: "move",
            status,
            note,
            confirmed,
            scheduled: when ? when + ":00+02:00" : null,
          }
        : { action: "save", ...draft };
      const post: Post = await request({
        ...data,
        id: current?.id,
        version: current?.version,
      });
      setPosts((prev) => [post, ...prev.filter((p) => p.id !== post.id)]);
      close();
      setSearch("");
      setFilter(post.status === "Archived" ? "Archived" : "Active");
      setSection(post.status === "Scheduled" ? "Calendar" : "Content");
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Could not save. Please retry.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function copyCaption() {
    try {
      await navigator.clipboard.writeText(current!.copy);
      setCopied(true);
    } catch {
      setError("Select the caption and copy it manually.");
    }
  }
  const metrics = [
    { label: "Draft", sub: "Ready to refine", icon: FileText },
    { label: "In review", sub: "Awaiting approval", icon: Clock3 },
    { label: "Approved", sub: "Ready to schedule", icon: Check },
    { label: "Scheduled", sub: "Manual publishing", icon: CalendarDays },
  ] as const;
  return (
    <div className="app-shell">
      <aside className={menu ? "sidebar sidebar-open" : "sidebar"}>
        <div className="brand">
          <Image
            src="/brand/logo-white.svg"
            alt="ISR Solutions"
            width={175}
            height={45}
            unoptimized
          />
          <button
            className="mobile-close icon-btn"
            onClick={() => setMenu(false)}
            aria-label="Close menu"
          >
            <X size={18} />
          </button>
        </div>
        <div className="workspace">
          <span className="eyebrow">WORKSPACE</span>
          <div className="workspace-current">
            <span className="workspace-avatar">IS</span>
            <span>
              <b>ISR Solutions</b>
              <small>Marketing Studio</small>
            </span>
          </div>
        </div>
        <div className="nav-label">GENERAL</div>
        <nav>
          {nav.map((n) => (
            <button
              key={n.name}
              className={section === n.name ? "nav-item active" : "nav-item"}
              onClick={() => {
                setSection(n.name);
                setSearch("");
                setFilter("Active");
                setMenu(false);
              }}
            >
              <n.icon size={17} strokeWidth={1.8} />
              {n.name}
            </button>
          ))}
        </nav>
        <div className="nav-label tools-label">WORKSPACE TOOLS</div>
        <nav>
          {[
            { name: "Brand kit", icon: PenLine },
            { name: "Settings", icon: Settings2 },
          ].map((n) => (
            <button
              key={n.name}
              className={section === n.name ? "nav-item active" : "nav-item"}
              onClick={() => {
                setSection(n.name);
                setSearch("");
                setFilter("Active");
                setMenu(false);
              }}
            >
              <n.icon size={17} strokeWidth={1.8} />
              {n.name}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <span className="sidebar-orb">
            <Sparkles size={18} />
          </span>
          <strong>Local workspace</strong>
          <p>Stored in PostgreSQL. Publishing is manual.</p>
          <span className="version">ISR STUDIO · v0.1</span>
        </div>
      </aside>
      <main className="main">
        <header className="topbar">
          <div className="breadcrumbs">
            <button
              className="mobile-menu icon-btn"
              onClick={() => setMenu(true)}
              aria-label="Open menu"
            >
              <Menu size={20} />
            </button>
            <span>Workspace</span>
            <span className="crumb-sep">/</span>
            <strong>{section}</strong>
          </div>
          <div className="top-actions">
            <span className="environment">
              <span className="live-dot" /> Local workspace
            </span>
            <div className="avatar">JR</div>
          </div>
        </header>
        <div className="content">
          <div className="page-header">
            <div>
              <div className="overline">
                ISR SOLUTIONS <span className="overline-line" /> MARKETING
                WORKSPACE
              </div>
              <h1>{section === "Overview" ? "Marketing overview" : section}</h1>
              <p>
                {section === "Overview"
                  ? "Plan, review and track your LinkedIn posts."
                  : section === "Content"
                    ? "Draft, review, and organise your next message."
                    : section === "Calendar"
                      ? "Planned posts in South African time (SAST). Publish manually on LinkedIn."
                      : "Your tools, thoughtfully organised."}
              </p>
            </div>
            <button
              className="primary-btn"
              disabled={loading || (!open && !!error)}
              onClick={() => create()}
              aria-label="New draft"
            >
              <Plus size={17} /> New draft
            </button>
          </div>

          {loading ? (
            <p role="status">Opening your workspace…</p>
          ) : error && !open ? (
            <div role="alert">
              {error}{" "}
              <button
                className="secondary-btn"
                onClick={() => location.reload()}
              >
                Retry
              </button>
            </div>
          ) : (
            <>
              {section === "Overview" && (
                <>
                  <div className="metrics">
                    {metrics.map((m) => (
                      <button
                        key={m.label}
                        className="metric"
                        onClick={() => {
                          setSection("Content");
                          setSearch("");
                          setFilter(m.label);
                        }}
                      >
                        <div className="metric-top">
                          <span>{m.label.toUpperCase()}</span>
                          <m.icon size={18} />
                        </div>
                        <div className="metric-value">{count(m.label)}</div>
                        <p>{m.sub}</p>
                      </button>
                    ))}
                  </div>
                  <section className="hero-panel">
                    <div>
                      <div className="hero-eyebrow">
                        <span /> POST TEMPLATE
                      </div>
                      <h2>
                        Your business.
                        <br />
                        <em>Made simpler.</em>
                      </h2>
                      <p>
                        We make digital tools work harder, so people don’t have
                        to. An introduction to ISR Solutions.
                      </p>
                      <button
                        onClick={() => create(intro)}
                        className="hero-link"
                      >
                        Use launch template <ArrowUpRight size={17} />
                      </button>
                    </div>
                    <div className="hero-art" aria-hidden="true">
                      <div className="halo h1" />
                      <div className="halo h2" />
                      <div className="hero-grid" />
                      <div className="art-card">
                        <div className="art-head">
                          <span />
                          <span />
                          <span />
                        </div>
                        <div className="art-line" />
                        <div className="art-bars">
                          {[28, 42, 38, 61, 52, 78, 89].map((h, i) => (
                            <div key={i} style={{ height: h + "%" }} />
                          ))}
                        </div>
                        <div className="art-foot" />
                      </div>
                      <div className="art-pill">
                        <span className="art-pulse" /> Operational clarity
                      </div>
                    </div>
                  </section>
                </>
              )}
              {["Overview", "Content", "Calendar"].includes(section) && (
                <section className="table-section">
                  <div className="section-head">
                    <div>
                      <h3>
                        {section === "Calendar"
                          ? "Publishing schedule"
                          : section === "Overview"
                            ? "Content pipeline"
                            : "Your content"}
                      </h3>
                      <p>
                        {section === "Calendar"
                          ? "Open a post to copy its caption or record publication."
                          : "Select a post to edit or review it."}
                      </p>
                    </div>
                    {section !== "Content" && (
                      <button
                        className="text-btn"
                        onClick={() => {
                          setSection("Content");
                          setFilter("Active");
                          setSearch("");
                        }}
                      >
                        View all content <ArrowUpRight size={16} />
                      </button>
                    )}
                  </div>
                  {section !== "Calendar" && (
                    <div className="table-toolbar">
                      <div className="search">
                        <Search size={17} />
                        <input
                          aria-label="Search content"
                          value={search}
                          onChange={(e) => setSearch(e.target.value)}
                          placeholder="Search content…"
                        />
                      </div>
                      <select
                        aria-label="Filter by status"
                        value={filter}
                        onChange={(e) => setFilter(e.target.value)}
                      >
                        {["Active", ...states].map((s) => (
                          <option key={s} value={s}>
                            {s === "Active" ? "All active" : s}
                          </option>
                        ))}
                      </select>
                      <span className="table-count">
                        {visible.length}{" "}
                        {visible.length === 1 ? "ITEM" : "ITEMS"}
                      </span>
                    </div>
                  )}
                  {visible.length ? (
                    <div className="table-wrap">
                      <table>
                        <thead>
                          <tr>
                            <th>CONTENT</th>
                            <th>CHANNEL</th>
                            <th>STATUS</th>
                            <th>DATE · SAST</th>
                            <th />
                          </tr>
                        </thead>
                        <tbody>
                          {visible.map((p) => (
                            <tr
                              key={p.id}
                              onClick={() => setCurrent(p)}
                              tabIndex={0}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") setCurrent(p);
                              }}
                            >
                              <td>
                                <div className="post-title">
                                  <span className="post-icon">
                                    <FileText size={16} />
                                  </span>
                                  <div>
                                    <b>{p.title}</b>
                                    <small>{p.tag}</small>
                                  </div>
                                </div>
                              </td>
                              <td>
                                <span className="channel">
                                  in <span>LinkedIn</span>
                                </span>
                              </td>
                              <td>
                                <span
                                  className={
                                    "status " +
                                    p.status.toLowerCase().replace(" ", "-")
                                  }
                                >
                                  <i />
                                  {p.status}
                                </span>
                              </td>
                              <td>
                                {p.scheduled
                                  ? formatDate(p.scheduled)
                                  : p.status === "Published"
                                    ? formatDate(
                                        p.history[p.history.length - 1].at,
                                      )
                                    : "—"}
                              </td>
                              <td>
                                <MoreHorizontal size={18} />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <div className="no-results">
                      {section === "Calendar"
                        ? "Schedule an approved post to see it here."
                        : search || filter !== "Active"
                          ? "No matching posts."
                          : "Create a draft or use the launch template to get started."}
                    </div>
                  )}
                </section>
              )}
              {section === "Analytics" && (
                <section className="table-section">
                  <div className="section-head">
                    <div>
                      <h3>Post counts by current status</h3>
                      <p>
                        Based on your workspace. LinkedIn engagement data is
                        unavailable.
                      </p>
                    </div>
                  </div>
                  {states.map((s) => (
                    <button
                      key={s}
                      className="summary"
                      onClick={() => {
                        setFilter(s);
                        setSection("Content");
                      }}
                    >
                      {s}
                      <progress value={count(s)} max={posts.length || 1} />
                      <b>{count(s)}</b>
                    </button>
                  ))}
                </section>
              )}
              {section === "Brand kit" && (
                <section className="brand-grid">
                  {[
                    ["logo.svg", "Primary logo"],
                    ["logo-white.svg", "Reversed logo"],
                    ["icon.svg", "App icon"],
                    ["og-image-1200x630.png", "Social image · 1200 × 630"],
                  ].map(([file, label]) => (
                    <a key={file} download href={"/brand/" + file}>
                      <Image
                        src={"/brand/" + file}
                        alt={label}
                        unoptimized
                        width={470}
                        height={240}
                      />
                      Download {label.toLowerCase()} ↓
                    </a>
                  ))}
                </section>
              )}
              {section === "Settings" && (
                <section className="table-section">
                  <div className="section-head">
                    <div>
                      <h3>ISR Solutions</h3>
                      <p>
                        Local PostgreSQL · Africa/Johannesburg · Manual
                        publishing
                      </p>
                      <p>
                        Exports include captions, dates and review history.
                        Store them privately.
                      </p>
                    </div>
                    <a
                      className="secondary-btn"
                      download="isr-posts.json"
                      href={
                        "data:application/json;charset=utf-8," +
                        encodeURIComponent(JSON.stringify(posts, null, 2))
                      }
                    >
                      Export posts
                    </a>
                  </div>
                </section>
              )}
            </>
          )}
          <footer>
            <span>© ISR Solutions</span>
            <span>LOCAL WORKSPACE · MANUAL PUBLISHING</span>
          </footer>
        </div>
      </main>

      <dialog
        ref={dialog}
        className="modal"
        aria-labelledby="dialog-title"
        onCancel={(e) => {
          e.preventDefault();
          if (!busy) close();
        }}
      >
        <div className="modal-title">
          <div>
            <span className="eyebrow">
              {editing ? "CONTENT STUDIO" : current?.status.toUpperCase()}
            </span>
            <h3 id="dialog-title">
              {editing
                ? current
                  ? "Edit draft"
                  : "Create a draft"
                : current?.title}
            </h3>
          </div>
          <button
            className="icon-btn"
            disabled={busy}
            onClick={close}
            aria-label="Close"
          >
            <X size={20} />
          </button>
        </div>
        {editing ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              save();
            }}
          >
            <label>
              Title
              <input
                required
                maxLength={150}
                value={draft.title}
                onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                placeholder="A headline for your post"
              />
            </label>
            <label>
              Topic
              <input
                value={draft.tag}
                maxLength={60}
                onChange={(e) => setDraft({ ...draft, tag: e.target.value })}
                placeholder="e.g. Automation"
              />
            </label>
            <label>
              LinkedIn caption
              <textarea
                rows={7}
                maxLength={3000}
                value={draft.copy}
                onChange={(e) => setDraft({ ...draft, copy: e.target.value })}
                placeholder="Write your post copy…"
              />
            </label>
            <div className="modal-note">
              <ShieldCheck size={17} />
              Save to PostgreSQL · {draft.copy.length}/3000 characters
            </div>
            <div className="modal-actions">
              <button
                type="button"
                className="secondary-btn"
                disabled={busy}
                onClick={close}
              >
                Cancel
              </button>
              <button
                className="primary-btn"
                disabled={busy || !draft.title.trim()}
              >
                <Check size={16} />
                Save draft
              </button>
            </div>
          </form>
        ) : (
          current && (
            <>
              <div className="preview-card">
                <Image
                  src="/brand/logo-white.svg"
                  alt="ISR Solutions"
                  unoptimized
                  width={162}
                  height={42}
                />
                <strong>{current.title}</strong>
                <small>{current.tag}</small>
              </div>
              <p className="detail-copy">
                {current.copy || "Add a caption before submitting for review."}
              </p>
              {current.copy && (
                <button className="text-btn" onClick={copyCaption}>
                  {copied ? "Copied" : "Copy caption"}
                </button>
              )}
              <details>
                <summary>Activity · {current.history.length}</summary>
                {current.history
                  .slice()
                  .reverse()
                  .map((entry, i) => (
                    <p key={i}>
                      {formatDate(entry.at)} · <b>{entry.status}</b>{" "}
                      {entry.status === "Scheduled"
                        ? formatDate(entry.note)
                        : entry.note}
                    </p>
                  ))}
              </details>
              {current.status === "In review" && (
                <label>
                  Review note (required to request changes)
                  <textarea
                    maxLength={500}
                    rows={3}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                  />
                </label>
              )}
              {current.status === "Approved" && (
                <label>
                  Planned date and time (SAST)
                  <input
                    type="datetime-local"
                    value={when}
                    onChange={(e) => setWhen(e.target.value)}
                  />
                </label>
              )}
              {current.scheduled && (
                <>
                  <div className="modal-note">
                    Planned for {formatDate(current.scheduled)} SAST. Publish
                    manually on LinkedIn.
                  </div>
                  <label className="confirm">
                    <input
                      type="checkbox"
                      checked={confirmed}
                      onChange={(e) => setConfirmed(e.target.checked)}
                    />
                    I published this post manually
                  </label>
                </>
              )}
              <div className="modal-actions">
                {current.status === "Draft" && (
                  <button
                    className="secondary-btn"
                    disabled={busy}
                    onClick={() => {
                      setDraft({
                        title: current.title,
                        copy: current.copy,
                        tag: current.tag,
                      });
                      setEditing(true);
                    }}
                  >
                    Edit draft
                  </button>
                )}
                {Object.entries(transitions[current.status]).map(
                  ([target, label]) => (
                    <button
                      key={target}
                      disabled={
                        busy ||
                        (target === "Draft" &&
                          current.status === "In review" &&
                          !note.trim()) ||
                        (target === "In review" && !current.copy) ||
                        (target === "Scheduled" && !when) ||
                        (target === "Published" && !confirmed)
                      }
                      className={
                        [
                          "Archive",
                          "Request changes",
                          "Unschedule",
                          "Return to draft",
                        ].includes(label)
                          ? "secondary-btn"
                          : "primary-btn"
                      }
                      onClick={() => save(target as Stage)}
                    >
                      {label}
                    </button>
                  ),
                )}
              </div>
            </>
          )
        )}
        {error && <p role="alert">{error}</p>}
      </dialog>
    </div>
  );
}
