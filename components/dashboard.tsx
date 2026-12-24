"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { getSupabase, supabaseConfigured } from "@/lib/supabase/client";
import { Icon, Logo } from "@/components/icons";
import { createId } from "@/lib/id";

const directoryGroups = [
  {
    name: "Money",
    icon: "wallet",
    items: ["Accounting", "Bank Accounts", "Credit Cards", "Loans", "Bills"],
  },
  {
    name: "Tax & insurance",
    icon: "shield",
    items: ["Taxes", "Insurance", "Medical"],
  },
  {
    name: "People",
    icon: "people",
    items: ["Email", "Payroll & HR Team", "Biz Partners", "Investors"],
  },
  {
    name: "Growth",
    icon: "growth",
    items: [
      "Marketing / Websites",
      "Sales & CRM",
      "Franchise",
      "Grants & Funding",
    ],
  },
  {
    name: "Library",
    icon: "library",
    items: ["Book", "Videos", "Templates", "Research", "AI Links"],
  },
  {
    name: "Workspace",
    icon: "briefcase",
    items: [
      "Operations",
      "Legal",
      "Home",
      "Car",
      "Personal",
      "Speaker",
      "Travel",
    ],
  },
];

type Note = {
  id: string;
  text: string;
  kind: "task" | "note";
  done: boolean;
  day: string;
};
type Link = { id: string; name: string; url: string; category: string };
type CalendarEvent = {
  id: string;
  summary?: string;
  htmlLink?: string;
  start: { date?: string; dateTime?: string };
  end: { date?: string; dateTime?: string };
};
const categories = [
  ["✨", "All"],
  ["📧", "Email"],
  ["🧾", "Accounting"],
  ["📣", "Marketing / Websites"],
  ["🤝", "Sales & CRM"],
  ["⚙️", "Operations"],
  ["🤝", "Biz Partners"],
  ["👥", "Payroll & HR Team"],
  ["🛡️", "Insurance"],
  ["💰", "Investors"],
  ["🍦", "Franchise"],
  ["🏛️", "Taxes"],
  ["📚", "Book"],
  ["🎥", "Videos"],
  ["📄", "Templates"],
  ["🔎", "Research"],
  ["🏥", "Medical"],
  ["✈️", "Travel"],
  ["💳", "Credit Cards"],
  ["🏦", "Loans"],
  ["💵", "Bank Accounts"],
  ["🧾", "Bills"],
  ["⚖️", "Legal"],
  ["🎁", "Grants & Funding"],
  ["🏠", "Home"],
  ["🚗", "Car"],
  ["👤", "Personal"],
  ["🎤", "Speaker"],
  ["🤖", "AI Links"],
];
const previewDay = new Date(2026, 11, 23);
const dayKey = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
const longDate = (date: Date) =>
  date.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
const previewEvents: CalendarEvent[] = [
  {
    id: "preview-1",
    summary:
      "HCMC: Christmas decorating, packing, friends, shopping, lên mộ, wedding photos",
    start: { date: "2026-12-23" },
    end: { date: "2026-12-24" },
  },
  {
    id: "preview-2",
    summary: "Qua thăm cha linh 875/15 trần hưng đạo phường chợ quán 5",
    start: { dateTime: "2026-12-23T10:45:00" },
    end: { dateTime: "2026-12-23T11:45:00" },
  },
];

export default function Dashboard({
  variant = "old",
}: {
  variant?: "old" | "new";
}) {
  const redesigned = variant === "new";
  const [tab, setTab] = useState<"Today" | "Directory" | "Search" | "Planner">(
    "Today",
  );
  const [searchType, setSearchType] = useState("All");
  const [addType, setAddType] = useState("Link");
  const searchRef = useRef<HTMLInputElement>(null);
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [providerToken, setProviderToken] = useState<string | null>(null);
  const [month, setMonth] = useState(new Date(2026, 11, 1));
  const [selected, setSelected] = useState(previewDay);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [calendarStatus, setCalendarStatus] = useState("Preview calendar");
  const [calendarBusy, setCalendarBusy] = useState(false);
  const [reload, setReload] = useState(0);
  const [notes, setNotes] = useState<Note[]>([]);
  const [links, setLinks] = useState<Link[]>([]);
  const [noteText, setNoteText] = useState("");
  const [noteKind, setNoteKind] = useState<"task" | "note">("task");
  const [showCompleted, setShowCompleted] = useState(true);
  const [category, setCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [openLinks, setOpenLinks] = useState<Link[]>([]);
  const [message, setMessage] = useState("");
  const [moreOpen, setMoreOpen] = useState(false);
  const [popupCat, setPopupCat] = useState<string | null>(null);
  const [editId, setEditId] = useState<string | null>(null);
  const [moveId, setMoveId] = useState<string | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editUrl, setEditUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [dataReady, setDataReady] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const upload = useRef<HTMLInputElement>(null);
  const notify = useCallback((text: string) => setMessage(text), []);

  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(""), 5000);
    return () => clearTimeout(timer);
  }, [message]);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).has("auth_error")) {
      notify("Google sign-in was not completed. Please try again.");
      window.history.replaceState({}, "", "/");
    }
    const supabase = getSupabase();
    if (!supabase) {
      setAuthReady(true);
      return;
    }
    const accept = (session: Session | null) => {
      setUser(session?.user ?? null);
      setProviderToken(session?.provider_token ?? null);
      setAuthReady(true);
    };
    supabase.auth.getSession().then(({ data, error }) => {
      if (error)
        notify("Could not restore your session. Please sign in again.");
      accept(data.session);
    });
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      setUser(session?.user ?? null);
      if (session?.provider_token) setProviderToken(session.provider_token);
      if (event === "SIGNED_OUT") {
        setProviderToken(null);
        setEvents([]);
      }
      setAuthReady(true);
    });
    return () => subscription.unsubscribe();
  }, [notify]);

  useEffect(() => {
    if (!authReady) return;
    let cancelled = false;
    setDataReady(false);
    setNotes([]);
    setLinks([]);
    setOpenLinks([]);
    const supabase = getSupabase();
    if (!user || !supabase) {
      try {
        setNotes(
          JSON.parse(
            localStorage.getItem("alter-notes") ||
              JSON.stringify([
                {
                  id: "sample-task-1",
                  text: "Review insurance renewal",
                  kind: "task",
                  done: false,
                  day: "2026-12-23",
                },
                {
                  id: "sample-task-2",
                  text: "Reconcile December statement",
                  kind: "task",
                  done: false,
                  day: "2026-12-23",
                },
                {
                  id: "sample-task-3",
                  text: "Send proposal to Nancy",
                  kind: "task",
                  done: false,
                  day: "2026-12-23",
                },
              ]),
          ),
        );
        const defaultLinks: Link[] = [
                {
                  id: "sample-link-email-1",
                  name: "Outlook",
                  url: "https://outlook.live.com/",
                  category: "Email",
                },
                {
                  id: "sample-link-accounting-1",
                  name: "QuickBooks",
                  url: "https://quickbooks.intuit.com/",
                  category: "Accounting",
                },
                {
                  id: "sample-link-marketing-1",
                  name: "LinkedIn",
                  url: "https://www.linkedin.com/",
                  category: "Marketing / Websites",
                },
                {
                  id: "sample-link-sales-1",
                  name: "WhatsApp",
                  url: "https://web.whatsapp.com/",
                  category: "Sales & CRM",
                },
                {
                  id: "sample-link-sales-2",
                  name: "Messenger",
                  url: "https://www.messenger.com/",
                  category: "Sales & CRM",
                },
                {
                  id: "sample-link-operations-1",
                  name: "Google Drive",
                  url: "https://drive.google.com/",
                  category: "Operations",
                },
                {
                  id: "sample-link-bizpartners-1",
                  name: "MoneyGram",
                  url: "https://www.moneygram.com/",
                  category: "Biz Partners",
                },
                {
                  id: "sample-link-payroll-1",
                  name: "ADP",
                  url: "https://www.adp.com/",
                  category: "Payroll & HR Team",
                },
                {
                  id: "sample-link-insurance-1",
                  name: "National General",
                  url: "https://nationalgeneral.com/",
                  category: "Insurance",
                },
                {
                  id: "sample-link-investors-1",
                  name: "Get Access",
                  url: "https://getaccess.com/",
                  category: "Investors",
                },
                {
                  id: "sample-link-franchise-1",
                  name: "WeFranch",
                  url: "https://wefranch.com/",
                  category: "Franchise",
                },
                {
                  id: "sample-link-taxes-1",
                  name: "CDTFA",
                  url: "https://www.cdtfa.ca.gov/",
                  category: "Taxes",
                },
                {
                  id: "sample-link-book-1",
                  name: "Amazon KDP",
                  url: "https://kdp.amazon.com/",
                  category: "Book",
                },
                {
                  id: "sample-link-videos-1",
                  name: "YouTube",
                  url: "https://www.youtube.com/",
                  category: "Videos",
                },
                {
                  id: "sample-link-templates-1",
                  name: "Google Docs",
                  url: "https://docs.google.com/",
                  category: "Templates",
                },
                {
                  id: "sample-link-research-1",
                  name: "Muse — muse.ai",
                  url: "https://muse.ai/",
                  category: "Research",
                },
                {
                  id: "sample-link-medical-1",
                  name: "Kaiser",
                  url: "https://healthy.kaiserpermanente.org/",
                  category: "Medical",
                },
                {
                  id: "sample-link-credit-1",
                  name: "Credit One",
                  url: "https://www.creditonebank.com/",
                  category: "Credit Cards",
                },
                {
                  id: "sample-link-loans-1",
                  name: "OneMain",
                  url: "https://www.onemainfinancial.com/",
                  category: "Loans",
                },
                {
                  id: "sample-link-bank-1",
                  name: "Wells Fargo",
                  url: "https://www.wellsfargo.com/",
                  category: "Bank Accounts",
                },
                {
                  id: "sample-link-bills-1",
                  name: "Spectrum",
                  url: "https://www.spectrum.net/",
                  category: "Bills",
                },
                {
                  id: "sample-link-legal-1",
                  name: "LegalShield",
                  url: "https://www.legalshield.com/",
                  category: "Legal",
                },
                {
                  id: "sample-link-grants-1",
                  name: "Grants.gov",
                  url: "https://www.grants.gov/",
                  category: "Grants & Funding",
                },
                {
                  id: "sample-link-home-1",
                  name: "Public Storage",
                  url: "https://www.publicstorage.com/",
                  category: "Home",
                },
                {
                  id: "sample-link-car-1",
                  name: "National General",
                  url: "https://nationalgeneral.com/",
                  category: "Car",
                },
                {
                  id: "sample-link-personal-1",
                  name: "Google Calendar",
                  url: "https://calendar.google.com/",
                  category: "Personal",
                },
                {
                  id: "sample-link-speaker-1",
                  name: "Slack",
                  url: "https://slack.com/",
                  category: "Speaker",
                },
                {
                  id: "sample-link-ai-1",
                  name: "Muse — muse.ai",
                  url: "https://muse.ai/",
                  category: "AI Links",
                },
                {
                  id: "sample-link-ai-2",
                  name: "ChatGPT",
                  url: "https://chatgpt.com/",
                  category: "AI Links",
                },
                {
                  id: "sample-link-ai-3",
                  name: "Claude",
                  url: "https://claude.ai/",
                  category: "AI Links",
                },
                {
                  id: "sample-link-ai-4",
                  name: "Grok",
                  url: "https://grok.com/",
                  category: "AI Links",
                },
        ];
        // Versioned seed: merge in any missing default links on first load of
        // this version, then respect the stored list (edits/deletes/reorders)
        // so returning visitors never need to clear localStorage to see links.
        const SEED_VERSION = "2";
        let seededLinks: Link[] = defaultLinks;
        try {
          const raw = localStorage.getItem("alter-links");
          const stored: Link[] = raw ? JSON.parse(raw) : [];
          const seededVer = localStorage.getItem("alter-links-seed");
          if (Array.isArray(stored) && seededVer === SEED_VERSION) {
            seededLinks = stored;
          } else {
            const existingIds = new Set(
              (Array.isArray(stored) ? stored : []).map((l) => l.id),
            );
            seededLinks = [
              ...(Array.isArray(stored) ? stored : []),
              ...defaultLinks.filter((d) => !existingIds.has(d.id)),
            ];
            localStorage.setItem("alter-links", JSON.stringify(seededLinks));
            localStorage.setItem("alter-links-seed", SEED_VERSION);
          }
        } catch {
          seededLinks = defaultLinks;
        }
        setLinks(seededLinks);
      } catch {
        notify("Preview data could not be loaded.");
      }
      setDataReady(true);
      return;
    }
    const now = new Date();
    setMonth(new Date(now.getFullYear(), now.getMonth(), 1));
    setSelected(now);
    Promise.all([
      supabase
        .from("notes")
        .select("id,text,kind,done,day")
        .order("created_at"),
      supabase.from("links").select("id,name,url,category").order("created_at"),
    ]).then(([n, l]) => {
      if (cancelled) return;
      if (n.error || l.error)
        notify(
          "Could not load workspace data. Check the Supabase schema and connection.",
        );
      else {
        setNotes(n.data as Note[]);
        setLinks(l.data as Link[]);
        setDataReady(true);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [user?.id, authReady, notify]); // User identity, not token refreshes, controls workspace loading.

  useEffect(() => {
    if (!user || !providerToken) {
      setEvents([]);
      setCalendarStatus(user ? "Connect Google Calendar" : "Preview calendar");
      return;
    }
    const controller = new AbortController();
    async function loadCalendar() {
      setCalendarBusy(true);
      try {
        const all: CalendarEvent[] = [];
        let nextPage = "";
        do {
          const params = new URLSearchParams({
            timeMin: new Date(
              month.getFullYear(),
              month.getMonth(),
              -6,
            ).toISOString(),
            timeMax: new Date(
              month.getFullYear(),
              month.getMonth() + 1,
              8,
            ).toISOString(),
            singleEvents: "true",
            orderBy: "startTime",
            maxResults: "2500",
          });
          if (nextPage) params.set("pageToken", nextPage);
          const response = await fetch(
            `https://www.googleapis.com/calendar/v3/calendars/primary/events?${params}`,
            {
              headers: { Authorization: `Bearer ${providerToken}` },
              signal: controller.signal,
            },
          );
          if (response.status === 401) {
            setProviderToken(null);
            throw new Error(
              "Calendar session expired. Reconnect Google Calendar.",
            );
          }
          if (response.status === 403)
            throw new Error(
              "Calendar access unavailable. Enable the Google Calendar API and reconnect with permission.",
            );
          if (!response.ok)
            throw new Error("Could not load Google Calendar. Try refreshing.");
          const data = await response.json();
          all.push(...(data.items || []));
          nextPage = data.nextPageToken || "";
        } while (nextPage);
        if (!controller.signal.aborted) {
          setEvents(all);
          setCalendarStatus("Calendar connected");
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setEvents([]);
          setCalendarStatus("Calendar unavailable");
          notify((error as Error).message);
        }
      } finally {
        if (!controller.signal.aborted) setCalendarBusy(false);
      }
    }
    loadCalendar();
    return () => {
      controller.abort();
      setCalendarBusy(false);
    };
  }, [user?.id, providerToken, month, reload, notify]);

  async function signIn() {
    const supabase = getSupabase();
    if (!supabase)
      return notify(
        "Add your Supabase environment variables first. See README.md for Google setup.",
      );
    setBusy(true);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback?view=${variant}`,
        scopes: "https://www.googleapis.com/auth/calendar.readonly",
        queryParams: { access_type: "online", prompt: "consent" },
      },
    });
    if (error) notify(error.message);
    setBusy(false);
  }

  async function signOut() {
    const { error } = await getSupabase()!.auth.signOut();
    if (error) notify(error.message);
    else {
      window.location.assign("/");
    }
  }

  async function addNote(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!noteText.trim() || !dataReady || busy) return;
    const note: Note = {
      id: createId(),
      text: noteText.trim(),
      kind: noteKind,
      done: false,
      day: dayKey(selected),
    };
    setBusy(true);
    if (user) {
      const { error } = await getSupabase()!
        .from("notes")
        .insert({ ...note, user_id: user.id });
      if (error) {
        setBusy(false);
        return notify(error.message);
      }
    } else {
      try {
        localStorage.setItem("alter-notes", JSON.stringify([...notes, note]));
      } catch {
        setBusy(false);
        return notify("Local storage is full or unavailable.");
      }
    }
    setNotes([...notes, note]);
    setNoteText("");
    setBusy(false);
  }

  async function changeNote(note: Note, remove = false) {
    if (busy) return;
    setBusy(true);
    const updated = remove
      ? notes.filter((n) => n.id !== note.id)
      : notes.map((n) => (n.id === note.id ? { ...n, done: !n.done } : n));
    if (user) {
      const table = getSupabase()!.from("notes");
      const { error } = await (remove
        ? table.delete().eq("id", note.id)
        : table.update({ done: !note.done }).eq("id", note.id));
      if (error) {
        setBusy(false);
        return notify(error.message);
      }
    } else {
      try {
        localStorage.setItem("alter-notes", JSON.stringify(updated));
      } catch {
        setBusy(false);
        return notify("Could not save your change.");
      }
    }
    setNotes(updated);
    setBusy(false);
  }

  async function addLink(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!dataReady || busy) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    if (addType !== "Link") {
      const text = String(data.get("name")).trim();
      if (!text) return;
      const note: Note = {
        id: createId(),
        text,
        kind: addType === "Task" ? "task" : "note",
        done: false,
        day: dayKey(selected),
      };
      setBusy(true);
      if (user) {
        const { error } = await getSupabase()!
          .from("notes")
          .insert({ ...note, user_id: user.id });
        if (error) {
          setBusy(false);
          return notify(error.message);
        }
      } else {
        try {
          localStorage.setItem("alter-notes", JSON.stringify([...notes, note]));
        } catch {
          setBusy(false);
          return notify("Could not save this item.");
        }
      }
      setNotes([...notes, note]);
      setBusy(false);
      form.reset();
      dialog.current?.close();
      return;
    }
    const url = String(data.get("url"));
    try {
      if (!["http:", "https:"].includes(new URL(url).protocol))
        throw new Error();
    } catch {
      return notify("Please enter a valid http or https URL.");
    }
    const link: Link = {
      id: createId(),
      name: String(data.get("name")).trim(),
      url,
      category: String(data.get("category")),
    };
    if (!link.name) return;
    setBusy(true);
    if (user) {
      const { error } = await getSupabase()!
        .from("links")
        .insert({ ...link, user_id: user.id });
      if (error) {
        setBusy(false);
        return notify(error.message);
      }
    } else {
      try {
        localStorage.setItem("alter-links", JSON.stringify([...links, link]));
      } catch {
        setBusy(false);
        return notify("Could not save this link.");
      }
    }
    setLinks([...links, link]);
    setBusy(false);
    form.reset();
    dialog.current?.close();
    notify("Link added to your workspace.");
  }

  function openCategory(label: string) {
    setCategory(label);
    setEditId(null);
    setMoveId(null);
    setPopupCat(label === "All" ? null : label);
  }

  function openWindow(link: Link) {
    setOpenLinks((current) =>
      current.some((o) => o.id === link.id) ? current : [...current, link],
    );
  }

  async function persistLinks(next: Link[]) {
    if (!user) {
      localStorage.setItem("alter-links", JSON.stringify(next));
    }
    setLinks(next);
  }

  // Reorder a link within the full list by dropping it onto another link.
  function reorderLinks(fromId: string, toId: string) {
    if (fromId === toId) return;
    const arr = [...links];
    const from = arr.findIndex((l) => l.id === fromId);
    const to = arr.findIndex((l) => l.id === toId);
    if (from < 0 || to < 0) return;
    const [moved] = arr.splice(from, 1);
    arr.splice(to, 0, moved);
    persistLinks(arr);
  }

  async function removeLink(link: Link) {
    if (!dataReady || busy) return;
    if (!window.confirm(`Delete “${link.name}”?`)) return;
    setBusy(true);
    try {
      if (user) {
        const { error } = await getSupabase()!
          .from("links")
          .delete()
          .eq("id", link.id);
        if (error) throw new Error(error.message);
      }
      await persistLinks(links.filter((l) => l.id !== link.id));
      notify(`“${link.name}” deleted.`);
    } catch {
      notify("Could not delete this link.");
    }
    setEditId(null);
    setMoveId(null);
    setBusy(false);
  }

  async function updateLink(link: Link, changes: Partial<Link>) {
    if (!dataReady || busy) return;
    if (changes.url !== undefined) {
      try {
        if (!["http:", "https:"].includes(new URL(changes.url).protocol))
          throw new Error();
      } catch {
        return notify("Please enter a valid http or https URL.");
      }
    }
    if (changes.name !== undefined && !changes.name.trim())
      return notify("A link needs a name.");
    const next = links.map((l) =>
      l.id === link.id ? { ...l, ...changes } : l,
    );
    setBusy(true);
    try {
      if (user) {
        const { error } = await getSupabase()!
          .from("links")
          .update(changes)
          .eq("id", link.id);
        if (error) throw new Error(error.message);
      }
      await persistLinks(next);
    } catch {
      notify("Could not update this link.");
    }
    setBusy(false);
  }

  function startEdit(link: Link) {
    setMoveId(null);
    setEditId(link.id);
    setEditName(link.name);
    setEditUrl(link.url);
  }

  async function saveEdit(link: Link) {
    await updateLink(link, { name: editName.trim(), url: editUrl.trim() });
    setEditId(null);
  }

  function LinkPopup() {
    if (!popupCat) return null;
    const row = categories.find((c) => c[1] === popupCat);
    const emoji = row ? row[0] : "🔗";
    const items = links.filter((l) => l.category === popupCat);
    return (
      <div
        className="link-popup"
        role="dialog"
        aria-label={`${popupCat} links`}
      >
        <div className="link-popup-head">
          <h3>
            <span>{emoji}</span> {popupCat}
          </h3>
          <p>Drag a link to reorder. ✏️ Edit, ⇄ Move, ↗ Open, or 🗑 Delete each link below.</p>
          <button
            className="link-popup-close"
            onClick={() => {
              setPopupCat(null);
              setEditId(null);
              setMoveId(null);
            }}
          >
            × Close
          </button>
        </div>
        {items.length === 0 ? (
          <p className="link-popup-empty">
            No links in {popupCat} yet. Use “+ Add link” to add one.
          </p>
        ) : (
          <ul className="link-popup-list">
            {items.map((l) => (
              <li
                key={l.id}
                className={dragId === l.id ? "lp-dragging" : undefined}
                draggable={editId !== l.id && moveId !== l.id}
                onDragStart={() => setDragId(l.id)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  if (dragId) reorderLinks(dragId, l.id);
                  setDragId(null);
                }}
                onDragEnd={() => setDragId(null)}
              >
                {editId === l.id ? (
                  <div className="link-popup-edit">
                    <input
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      placeholder="Name"
                      aria-label="Link name"
                    />
                    <input
                      value={editUrl}
                      onChange={(e) => setEditUrl(e.target.value)}
                      placeholder="https://"
                      aria-label="Link URL"
                    />
                    <div className="link-popup-actions">
                      <button
                        className="lp-open"
                        disabled={busy}
                        onClick={() => saveEdit(l)}
                      >
                        ✓ Save
                      </button>
                      <button onClick={() => setEditId(null)}>Cancel</button>
                    </div>
                  </div>
                ) : (
                  <>
                    <a
                      className="link-popup-name"
                      href={l.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => openWindow(l)}
                    >
                      {l.name}
                    </a>
                    <div className="link-popup-meta">
                      {emoji} {l.category} · links
                    </div>
                    {moveId === l.id ? (
                      <div className="link-popup-move">
                        <select
                          defaultValue={l.category}
                          aria-label="Move to category"
                          onChange={(e) => {
                            updateLink(l, { category: e.target.value });
                            setMoveId(null);
                          }}
                        >
                          {categories
                            .filter((c) => c[1] !== "All")
                            .map(([, label]) => (
                              <option key={label} value={label}>
                                {label}
                              </option>
                            ))}
                        </select>
                        <button onClick={() => setMoveId(null)}>Cancel</button>
                      </div>
                    ) : (
                      <div className="link-popup-actions">
                        <button disabled={busy} onClick={() => startEdit(l)}>
                          ✏️ Edit
                        </button>
                        <button
                          disabled={busy}
                          onClick={() => {
                            setEditId(null);
                            setMoveId(l.id);
                          }}
                        >
                          ⇄ Move
                        </button>
                        <a
                          className="lp-open"
                          href={l.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => openWindow(l)}
                        >
                          ↗ Open
                        </a>
                        <button
                          className="lp-delete"
                          disabled={busy}
                          onClick={() => removeLink(l)}
                        >
                          🗑 Delete
                        </button>
                      </div>
                    )}
                  </>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  }

  async function uploadStatements(files: FileList | null) {
    if (!files?.length) return;
    if (!user) return notify("Sign in to securely upload statements.");
    setBusy(true);
    let count = 0;
    for (const file of Array.from(files)) {
      if (file.type !== "application/pdf" || file.size > 20 * 1024 * 1024) {
        notify("Only PDF files up to 20 MB are supported.");
        continue;
      }
      const path = `${user.id}/${createId()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
      const { error } = await getSupabase()!
        .storage.from("statements")
        .upload(path, file);
      if (error) {
        notify(error.message);
        setBusy(false);
        return;
      }
      count++;
    }
    if (count)
      notify(
        `${count} statement${count === 1 ? "" : "s"} stored privately. Transaction extraction is not configured.`,
      );
    setBusy(false);
    if (upload.current) upload.current.value = "";
  }

  const displayEvents = user ? events : previewEvents;
  function eventsFor(date: Date) {
    const key = dayKey(date);
    const start = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    const end = new Date(
      date.getFullYear(),
      date.getMonth(),
      date.getDate() + 1,
    );
    return displayEvents.filter((e) => {
      if (e.start.date)
        return e.start.date <= key && (e.end.date || e.start.date) > key;
      return (
        new Date(e.start.dateTime!) < end &&
        new Date(e.end.dateTime || e.start.dateTime!) > start
      );
    });
  }
  const selectedEvents = eventsFor(selected);
  const filteredLinks = links.filter(
    (l) =>
      (category === "All" || l.category === category) &&
      `${l.name} ${l.url} ${l.category}`
        .toLowerCase()
        .includes(search.toLowerCase()),
  );
  const visibleNotes = notes.filter(
    (n) =>
      n.day === dayKey(selected) &&
      (showCompleted || !n.done) &&
      n.text.toLowerCase().includes(search.toLowerCase()),
  );
  const today = user ? new Date() : previewDay;
  const monthLabel = month.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });
  const daysInMonth = new Date(
    month.getFullYear(),
    month.getMonth() + 1,
    0,
  ).getDate();
  const name =
    user?.user_metadata?.full_name ||
    user?.email?.split("@")[0] ||
    "Thang Truong";
  function moveWeek(amount: number) {
    const date = new Date(selected);
    date.setDate(date.getDate() + amount);
    setSelected(date);
    setMonth(new Date(date.getFullYear(), date.getMonth(), 1));
  }
  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key === "k") {
        event.preventDefault();
        setTab("Search");
        setTimeout(() => searchRef.current?.focus(), 0);
      }
    }
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, []);

  return (
    <div className={redesigned ? "redesigned" : "classic"}>
      {redesigned ? (
        <>
          <header className="new-header">
            <a className="new-brand" href="/">
              <Logo /> <span>Alter Ego</span>
            </a>
            <nav className="new-nav" aria-label="Workspace navigation">
              {(["Today", "Directory", "Search", "Planner"] as const).map(
                (item, i) => (
                  <button
                    key={item}
                    className={tab === item ? "active" : ""}
                    onClick={() => {
                      setTab(item);
                      setSearch("");
                      setCategory("All");
                      if (item === "Today") {
                        setSelected(today);
                        setMonth(
                          new Date(today.getFullYear(), today.getMonth(), 1),
                        );
                      }
                    }}
                  >
                    <Icon name={["sun", "grid", "search", "calendar"][i]} />
                    {item}
                  </button>
                ),
              )}
            </nav>
            <div className="new-header-actions">
              <button
                className="icon-button"
                aria-label="Search workspace"
                onClick={() => {
                  setTab("Search");
                  setTimeout(() => searchRef.current?.focus(), 0);
                }}
              >
                <Icon name="search" />
              </button>
              <button
                className="new-add"
                aria-label="Add"
                disabled={!dataReady}
                onClick={() => {
                  setAddType("Link");
                  dialog.current?.showModal();
                }}
              >
                <span>＋</span> Add
              </button>
              <button
                className="avatar"
                aria-label="Account menu"
                aria-expanded={moreOpen}
                onClick={() => setMoreOpen(!moreOpen)}
              >
                {user
                  ? name
                      .split(" ")
                      .map((s: string) => s[0])
                      .slice(0, 2)
                      .join("")
                  : "TT"}
              </button>
              {moreOpen && (
                <div className="new-account dropdown">
                  <strong>{user ? name : "Preview workspace"}</strong>
                  <span>{user?.email || "Sample data · saved locally"}</span>
                  <a href="/dashboard/old">Switch to old dashboard ↗</a>
                  <a href="/">Dashboard chooser</a>
                  <button onClick={signIn}>
                    {user ? "Reconnect Google Calendar" : "Sign in with Google"}
                  </button>
                  {user && <button onClick={signOut}>Sign out</button>}
                </div>
              )}
            </div>
          </header>
          {!user && (
            <div className="new-preview">
              Preview workspace · sample links and events{" "}
              <button onClick={signIn}>
                Sign in to connect your account ↗
              </button>
            </div>
          )}
          <main className="new-main">
            {tab === "Today" && (
              <>
                <section className="greeting">
                  <div className="greeting-content">
                    <p className="eyebrow">
                      {today.toLocaleDateString("en-US", {
                        weekday: "long",
                        month: "long",
                        day: "numeric",
                      })}
                    </p>
                    <h1>
                      Good{" "}
                      {user
                        ? new Date().getHours() < 12
                          ? "morning"
                          : new Date().getHours() < 18
                            ? "afternoon"
                            : "evening"
                        : "morning"}
                      , {name.split(" ")[0]}
                    </h1>
                    <label className="new-search hero-search">
                      <Icon name="search" />
                      <input
                        placeholder="Search links, documents, tasks..."
                        aria-label="Search workspace"
                        onFocus={() => {
                          setTab("Search");
                          setTimeout(() => searchRef.current?.focus(), 0);
                        }}
                      />
                      <kbd>⌘ K</kbd>
                    </label>
                  </div>
                </section>
                <div className="section-heading">
                  <h2>Quick access</h2>
                  <button
                    onClick={() => {
                      setTab("Directory");
                      setCategory("All");
                    }}
                  >
                    All categories <span>→</span>
                  </button>
                </div>
                <div className="quick-grid">
                  {links.slice(0, 4).map((l, i) => (
                    <a
                      href={l.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="quick-card"
                      key={l.id}
                      onClick={() =>
                        setOpenLinks((current) =>
                          current.some((x) => x.id === l.id)
                            ? current
                            : [...current, l],
                        )
                      }
                    >
                      <span className={`resource-icon tone-${i}`}>
                        <Icon
                          name={["calculator", "bank", "shield", "play"][i]}
                        />
                      </span>
                      <span>
                        <strong>{l.name}</strong>
                        <small>{l.category}</small>
                      </span>
                      <span className="external">↗</span>
                    </a>
                  ))}
                  {!links.length && (
                    <button
                      className="empty-quick"
                      onClick={() => {
                        setAddType("Link");
                        dialog.current?.showModal();
                      }}
                    >
                      ＋ Add your first quick-access link
                    </button>
                  )}
                </div>
              </>
            )}
            {tab === "Directory" && (
              <>
                <div className="page-heading">
                  <h1>{category === "All" ? "Directory" : category}</h1>
                  <label className="new-search">
                    <Icon name="search" />
                    <input
                      ref={searchRef}
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Filter categories or resources..."
                      aria-label="Filter directory"
                    />
                    <kbd>⌘ K</kbd>
                  </label>
                </div>
                {category === "All" ? (
                  <div className="directory-grid">
                    {directoryGroups.map((group, i) => {
                      const items = group.items.filter(
                        (item) =>
                          !search ||
                          item.toLowerCase().includes(search.toLowerCase()) ||
                          group.name
                            .toLowerCase()
                            .includes(search.toLowerCase()) ||
                          links.some(
                            (l) =>
                              l.category === item &&
                              l.name
                                .toLowerCase()
                                .includes(search.toLowerCase()),
                          ),
                      );
                      return (
                        items.length > 0 && (
                          <section className="directory-card" key={group.name}>
                            <h2>
                              <span className={`resource-icon tone-${i}`}>
                                <Icon name={group.icon} />
                              </span>
                              {group.name}
                            </h2>
                            {items.map((item) => (
                              <button
                                key={item}
                                onClick={() => {
                                  setCategory(item);
                                  setSearch("");
                                }}
                              >
                                <span>{item}</span>
                                <span>›</span>
                              </button>
                            ))}
                          </section>
                        )
                      );
                    })}
                  </div>
                ) : (
                  <>
                    <button
                      className="back-link"
                      onClick={() => setCategory("All")}
                    >
                      ← All categories
                    </button>
                    <div className="new-link-grid">
                      {filteredLinks.map((l) => (
                        <a
                          className="new-link-card"
                          key={l.id}
                          href={l.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() =>
                            setOpenLinks((current) =>
                              current.some((x) => x.id === l.id)
                                ? current
                                : [...current, l],
                            )
                          }
                        >
                          <span className="resource-icon tone-0">
                            <Icon name="link" />
                          </span>
                          <strong>{l.name}</strong>
                          <small>{new URL(l.url).hostname}</small>
                          <span className="external">↗</span>
                        </a>
                      ))}
                    </div>
                    {!filteredLinks.length && (
                      <div className="new-empty">
                        <Icon name="link" />
                        <h2>A home for your {category.toLowerCase()} links</h2>
                        <p>Add the tools and resources you use most.</p>
                        <button
                          className="new-add"
                          onClick={() => {
                            setAddType("Link");
                            dialog.current?.showModal();
                          }}
                        >
                          ＋ Add a link
                        </button>
                      </div>
                    )}
                  </>
                )}
              </>
            )}
            {tab === "Search" && (
              <>
                <section className="search-intro">
                  <p className="eyebrow">WORKSPACE SEARCH</p>
                  <h1>What are you looking for?</h1>
                  <label className="new-search big-search">
                    <Icon name="search" />
                    <input
                      ref={searchRef}
                      autoFocus
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder={"Try “insurance” or “Nancy”"}
                      aria-label="Search all workspace items"
                    />
                    <kbd>⌘ K</kbd>
                  </label>
                  <div className="search-filters">
                    {[
                      "All",
                      "Links",
                      "Documents",
                      "Tasks",
                      "Notes",
                      "Contacts",
                    ].map((t) => (
                      <button
                        key={t}
                        className={searchType === t ? "active" : ""}
                        onClick={() => setSearchType(t)}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </section>
                <div className="search-results">
                  {["All", "Links"].includes(searchType) &&
                    filteredLinks.map((l) => (
                      <a
                        className="search-result"
                        href={l.url}
                        key={l.id}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <span className="resource-icon tone-0">
                          <Icon name="link" />
                        </span>
                        <span>
                          <strong>{l.name}</strong>
                          <small>Link · {l.category}</small>
                        </span>
                        <span>↗</span>
                      </a>
                    ))}
                  {["All", "Tasks", "Notes"].includes(searchType) &&
                    notes
                      .filter(
                        (n) =>
                          n.text.toLowerCase().includes(search.toLowerCase()) &&
                          (searchType === "All" ||
                            n.kind ===
                              (searchType === "Tasks" ? "task" : "note")),
                      )
                      .map((n) => (
                        <button
                          className="search-result"
                          key={n.id}
                          onClick={() => {
                            const [y, m, d] = n.day.split("-").map(Number);
                            setSelected(new Date(y, m - 1, d));
                            setMonth(new Date(y, m - 1, 1));
                            setTab("Planner");
                          }}
                        >
                          <span className="resource-icon tone-3">
                            <Icon name="calendar" />
                          </span>
                          <span>
                            <strong>{n.text}</strong>
                            <small>
                              {n.kind === "task" ? "Task" : "Note"} · {n.day}
                            </small>
                          </span>
                          <span>→</span>
                        </button>
                      ))}
                  {["Documents", "Contacts"].includes(searchType) && (
                    <div className="new-empty">
                      <p>
                        No {searchType.toLowerCase()} indexed yet.{" "}
                        {searchType === "Documents"
                          ? "PDF statements can be securely uploaded below."
                          : "Save your contact directories as links."}
                      </p>
                    </div>
                  )}
                </div>
              </>
            )}
            {tab === "Planner" && (
              <>
                <div className="page-heading">
                  <h1>
                    {selected.toLocaleDateString("en-US", {
                      month: "long",
                      year: "numeric",
                    })}
                  </h1>
                  <div className="planner-controls">
                    <button
                      aria-label="Previous week"
                      onClick={() => moveWeek(-7)}
                    >
                      ‹
                    </button>
                    <button
                      onClick={() => {
                        setSelected(today);
                        setMonth(
                          new Date(today.getFullYear(), today.getMonth(), 1),
                        );
                      }}
                    >
                      <Icon name="calendar" /> Today
                    </button>
                    <button aria-label="Next week" onClick={() => moveWeek(7)}>
                      ›
                    </button>
                  </div>
                </div>
                <div className="week-strip">
                  {Array.from({ length: 7 }, (_, i) => {
                    const date = new Date(selected);
                    date.setDate(
                      selected.getDate() - ((selected.getDay() + 6) % 7) + i,
                    );
                    return (
                      <button
                        className={
                          dayKey(date) === dayKey(selected) ? "active" : ""
                        }
                        key={i}
                        onClick={() => {
                          setSelected(date);
                          if (
                            date.getMonth() !== month.getMonth() ||
                            date.getFullYear() !== month.getFullYear()
                          )
                            setMonth(
                              new Date(date.getFullYear(), date.getMonth(), 1),
                            );
                        }}
                      >
                        <span>
                          {date.toLocaleDateString("en-US", {
                            weekday: "short",
                          })}
                        </span>
                        <strong>{date.getDate()}</strong>
                        <small>
                          {eventsFor(date).length || (!user && i < 5)
                            ? "•"
                            : "\u00a0"}
                        </small>
                      </button>
                    );
                  })}
                </div>
              </>
            )}
            {(tab === "Today" || tab === "Planner") && (
              <div className="new-two-column">
                <section className="new-panel schedule-panel">
                  <div className="section-heading">
                    <h2>
                      {tab === "Today"
                        ? "Today’s schedule"
                        : selected.toLocaleDateString("en-US", {
                            month: "long",
                            day: "numeric",
                          })}
                    </h2>
                    {tab === "Today" ? (
                      <button onClick={() => setTab("Planner")}>
                        View week <span>→</span>
                      </button>
                    ) : (
                      <a
                        href="https://calendar.google.com"
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Open calendar ↗
                      </a>
                    )}
                  </div>
                  {calendarBusy ? (
                    <p className="new-muted">Loading your Google Calendar…</p>
                  ) : selectedEvents.length ? (
                    selectedEvents.map((e, i) => (
                      <div className="schedule-row" key={e.id}>
                        <time>
                          {e.start.date
                            ? "All day"
                            : new Date(e.start.dateTime!).toLocaleTimeString(
                                "en-US",
                                { hour: "numeric", minute: "2-digit" },
                              )}
                        </time>
                        <div className={`event-detail event-${i % 3}`}>
                          <strong>
                            {e.htmlLink ? (
                              <a
                                href={e.htmlLink}
                                target="_blank"
                                rel="noopener noreferrer"
                              >
                                {e.summary || "(Untitled event)"}
                              </a>
                            ) : (
                              e.summary
                            )}
                          </strong>
                          <span>
                            {user ? "Google Calendar" : "Preview event"}
                          </span>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="new-empty">
                      <Icon name="calendar" />
                      <p>
                        {providerToken
                          ? "A little breathing room. No events for this day."
                          : "Your schedule, all in one place."}
                      </p>
                      {!providerToken && (
                        <button className="new-add" onClick={signIn}>
                          Connect Google Calendar
                        </button>
                      )}
                    </div>
                  )}
                  <div className="new-calendar-status">
                    <span>
                      {!user
                        ? "○ Sample events · preview only"
                        : `○ ${calendarStatus}`}
                    </span>
                    <button
                      onClick={() =>
                        providerToken ? setReload(reload + 1) : signIn()
                      }
                    >
                      {providerToken ? "Refresh ↻" : "Connect ↗"}
                    </button>
                    {providerToken && (
                      <button
                        onClick={() => {
                          setProviderToken(null);
                          notify(
                            "Calendar disconnected locally. Revoke access in Google Account settings if needed.",
                          );
                        }}
                      >
                        Disconnect
                      </button>
                    )}
                  </div>
                </section>
                <section className="new-panel tasks-panel">
                  <div className="section-heading">
                    <h2>
                      Tasks{" "}
                      <span className="task-count">
                        {
                          notes.filter(
                            (n) =>
                              n.day === dayKey(selected) &&
                              n.kind === "task" &&
                              n.done,
                          ).length
                        }{" "}
                        /{" "}
                        {
                          notes.filter(
                            (n) =>
                              n.day === dayKey(selected) && n.kind === "task",
                          ).length
                        }
                      </span>
                    </h2>
                    <button
                      onClick={() => {
                        setAddType("Task");
                        dialog.current?.showModal();
                      }}
                    >
                      Add task <span>＋</span>
                    </button>
                  </div>
                  <div className="new-tasks">
                    {visibleNotes
                      .filter((n) => n.kind === "task")
                      .map((n) => (
                        <div
                          key={n.id}
                          className={`new-task ${n.done ? "done" : ""}`}
                        >
                          <input
                            type="checkbox"
                            checked={n.done}
                            disabled={busy}
                            onChange={() => changeNote(n)}
                            aria-label={`Complete ${n.text}`}
                          />
                          <span>{n.text}</span>
                          <button
                            className="delete-note"
                            aria-label={`Delete ${n.text}`}
                            onClick={() => changeNote(n, true)}
                          >
                            ×
                          </button>
                        </div>
                      ))}
                    {!visibleNotes.some((n) => n.kind === "task") && (
                      <p className="new-muted">
                        A fresh start. Add a task for your day.
                      </p>
                    )}
                  </div>
                  <div className="daily-note">
                    <h3>Daily note</h3>
                    {visibleNotes
                      .filter((n) => n.kind === "note")
                      .map((n) => (
                        <div className="daily-note-item" key={n.id}>
                          <p>{n.text}</p>
                          <button
                            aria-label="Delete note"
                            onClick={() => changeNote(n, true)}
                          >
                            ×
                          </button>
                        </div>
                      ))}
                    <form onSubmit={addNote}>
                      <input
                        aria-label="Daily note, press Enter to save"
                        placeholder="Jot down a reminder..."
                        value={noteText}
                        onChange={(e) => {
                          setNoteText(e.target.value);
                          setNoteKind("note");
                        }}
                        disabled={!dataReady || busy}
                      />
                      <button
                        aria-label="Save daily note"
                        disabled={!noteText.trim() || busy}
                      >
                        ↵
                      </button>
                    </form>
                  </div>
                </section>
              </div>
            )}
            {openLinks.length > 0 && (
              <section className="new-open">
                <h3>Today’s windows</h3>
                <div>
                  {openLinks.map((l) => (
                    <span key={l.id}>
                      <a href={l.url} target="_blank" rel="noopener noreferrer">
                        {l.name} ↗
                      </a>
                      <button
                        aria-label={`Close ${l.name}`}
                        onClick={() =>
                          setOpenLinks(openLinks.filter((o) => o.id !== l.id))
                        }
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              </section>
            )}
            <footer className="new-footer">
              <span>Alter Ego · A little more clarity, every day.</span>
              <div>
                <input
                  ref={upload}
                  type="file"
                  accept="application/pdf"
                  multiple
                  hidden
                  onChange={(e) => uploadStatements(e.target.files)}
                />
                <button disabled={busy} onClick={() => upload.current?.click()}>
                  ↑ Upload statements
                </button>
                <a href="/dashboard/old">Old dashboard ↗</a>
              </div>
            </footer>
          </main>
        </>
      ) : (
        <>
          <header className="masthead">
            <a className="brand" href="/">
              {name} <span>✦⌄</span>
            </a>
            <p className="quote">
              “Success is the tedious work no one else wants to do” — Nancy
              <br />
              Rosales, Alter Ego CEO
            </p>
            <div className="header-actions">
              <span className="date-badge">
                📅{" "}
                {user
                  ? new Date().toLocaleDateString("en-US", {
                      weekday: "short",
                      month: "short",
                      day: "numeric",
                      year: "2-digit",
                    })
                  : "Wed. Dec. 23, 26 · 8:51 AM"}
              </span>
              <div className="more-wrap">
                <button
                  onClick={() => setMoreOpen(!moreOpen)}
                  aria-expanded={moreOpen}
                >
                  ⊙ More
                </button>
                {moreOpen && (
                  <div className="dropdown">
                    <strong>Workspace</strong>
                    <span>{user?.email || "Local preview mode"}</span>
                    <button onClick={signIn}>Connect Google Calendar</button>
                    <button
                      onClick={() => {
                        setMoreOpen(false);
                        notify(
                          "Links and notes save to Supabase when signed in, or this browser in preview mode.",
                        );
                      }}
                    >
                      About this workspace
                    </button>
                  </div>
                )}
              </div>
              {user ? (
                <button className="primary" onClick={signOut}>
                  🚪 Sign out
                </button>
              ) : (
                <button
                  className="primary"
                  disabled={busy || !authReady}
                  onClick={signIn}
                >
                  <span className="google-g">G</span> Sign in with Google
                </button>
              )}
            </div>
          </header>
          <div className="preview">
            {user
              ? `✓ Your workspace · ${user.email}`
              : "⚠ Preview — your real data moves over after testing."}
          </div>
          <main className="workspace">
            <div className="upload-bar">
              <button disabled={busy} onClick={() => upload.current?.click()}>
                ⬆ Upload statements — Money In / Money Out
              </button>
              <span>Select multiple PDFs at once</span>
              <input
                ref={upload}
                type="file"
                accept="application/pdf"
                multiple
                hidden
                onChange={(e) => uploadStatements(e.target.files)}
              />
            </div>
            <div className="search-bar">
              <label className="search">
                <span>🔍</span>
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search links, contacts, documents, bills and notes"
                  aria-label="Search links and notes"
                />
                {search && (
                  <button
                    onClick={() => setSearch("")}
                    aria-label="Clear search"
                  >
                    ×
                  </button>
                )}
              </label>
              <button
                className="primary"
                disabled={!dataReady}
                onClick={() => dialog.current?.showModal()}
              >
                + Add link
              </button>
            </div>
            <section className="windows">
              <span>TODAY’S WINDOWS</span>
              <small>Links you open stay here until you close them.</small>
            </section>
            {openLinks.length > 0 && (
              <div className="open-windows">
                {openLinks.map((l) => (
                  <div key={l.id}>
                    <a href={l.url} target="_blank" rel="noopener noreferrer">
                      ↗ {l.name}
                    </a>
                    <button
                      aria-label={`Close ${l.name}`}
                      onClick={() =>
                        setOpenLinks(openLinks.filter((o) => o.id !== l.id))
                      }
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}
            <div className="dashboard-grid">
              <aside>
                <div className="utility">
                  <button
                    onClick={() =>
                      notify("Assistant integration is not configured yet.")
                    }
                  >
                    🤖 Assistant⌄
                  </button>
                  <button
                    className="gear"
                    aria-label="Assistant settings"
                    onClick={() =>
                      notify(
                        "Connect your preferred assistant service to enable this feature.",
                      )
                    }
                  >
                    ⚙
                  </button>
                </div>
                <div className="utility">
                  <button
                    onClick={() => {
                      setCategory("Email");
                    }}
                  >
                    💬 Messaging⌄
                  </button>
                  <button
                    className="gear"
                    aria-label="Messaging settings"
                    onClick={() =>
                      notify(
                        "Add your email and messaging tools as links to get started.",
                      )
                    }
                  >
                    ⚙
                  </button>
                </div>
                <h2 className="category-title">CATEGORIES</h2>
                <nav aria-label="Categories">
                  {categories.map(([emoji, label]) => (
                    <button
                      key={label}
                      className={`category ${category === label && category !== "All" ? "selected" : ""}`}
                      aria-pressed={category === label}
                      onClick={() => openCategory(label)}
                    >
                      <span>{emoji}</span> {label}
                    </button>
                  ))}
                </nav>
              </aside>
              {LinkPopup()}
              <section className="calendar panel" aria-label="Calendar">
                <div className="calendar-header">
                  <strong>
                    {monthLabel}{" "}
                    <span>
                      ·{" "}
                      {dayKey(today).slice(0, 7) === dayKey(month).slice(0, 7)
                        ? "Today"
                        : ""}
                    </span>
                  </strong>
                  <div className="month-controls">
                    <button
                      aria-label="Previous month"
                      onClick={() =>
                        setMonth(
                          new Date(
                            month.getFullYear(),
                            month.getMonth() - 1,
                            1,
                          ),
                        )
                      }
                    >
                      ‹
                    </button>
                    <button
                      className="today-button"
                      onClick={() => {
                        setMonth(
                          new Date(today.getFullYear(), today.getMonth(), 1),
                        );
                        setSelected(today);
                      }}
                    >
                      Today
                    </button>
                    <button
                      aria-label="Next month"
                      onClick={() =>
                        setMonth(
                          new Date(
                            month.getFullYear(),
                            month.getMonth() + 1,
                            1,
                          ),
                        )
                      }
                    >
                      ›
                    </button>
                  </div>
                </div>
                <div className="weekdays">
                  {["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"].map(
                    (d) => (
                      <span key={d}>{d}</span>
                    ),
                  )}
                </div>
                <div className="calendar-days">
                  {Array.from({ length: month.getDay() }, (_, i) => (
                    <span key={`empty-${i}`} />
                  ))}
                  {Array.from({ length: daysInMonth }, (_, i) => {
                    const date = new Date(
                      month.getFullYear(),
                      month.getMonth(),
                      i + 1,
                    );
                    return (
                      <button
                        key={i}
                        aria-label={longDate(date)}
                        aria-pressed={dayKey(date) === dayKey(selected)}
                        className={`${dayKey(date) === dayKey(selected) ? "selected-day" : ""} ${!user || eventsFor(date).length ? "has-events" : ""}`}
                        onClick={() => setSelected(date)}
                      >
                        {i + 1}
                      </button>
                    );
                  })}
                </div>
                <div className="agenda">
                  <h3>
                    {selected.toLocaleDateString("en-US", {
                      weekday: "long",
                      month: "long",
                      day: "numeric",
                    })}
                    {dayKey(selected) === dayKey(today) ? " · Today" : ""}
                  </h3>
                  {calendarBusy ? (
                    <p className="muted">Loading your calendar…</p>
                  ) : selectedEvents.length ? (
                    <ul>
                      {selectedEvents.map((e) => (
                        <li key={e.id}>
                          <span>
                            {selected.toLocaleDateString("en-US", {
                              month: "short",
                              day: "numeric",
                            })}
                            {e.start.date
                              ? " · all day "
                              : `, ${new Date(e.start.dateTime!).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}–${new Date(e.end.dateTime!).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })} `}
                          </span>
                          {e.htmlLink ? (
                            <a
                              href={e.htmlLink}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              {e.summary || "(Untitled event)"}
                            </a>
                          ) : (
                            <strong>{e.summary}</strong>
                          )}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="muted">
                      {user && !providerToken
                        ? "Connect Google Calendar to see your events."
                        : "No events for this day."}
                    </p>
                  )}
                </div>
                <div className="calendar-footer">
                  <button
                    className={calendarBusy ? "refresh spinning" : "refresh"}
                    disabled={calendarBusy}
                    onClick={() =>
                      providerToken
                        ? setReload(reload + 1)
                        : notify(
                            "Connect Google Calendar to refresh your real events.",
                          )
                    }
                    aria-label="Refresh calendar"
                  >
                    ↻
                  </button>
                  {providerToken ? (
                    <button
                      className="text-button"
                      onClick={() => {
                        setProviderToken(null);
                        setEvents([]);
                        notify(
                          "Calendar disconnected from this workspace. To revoke permission, use your Google Account security settings.",
                        );
                      }}
                    >
                      Disconnect
                    </button>
                  ) : (
                    <button
                      className="text-button"
                      disabled={busy}
                      onClick={signIn}
                    >
                      Connect Google Calendar
                    </button>
                  )}
                </div>
                <div
                  className={`connection ${!user ? "preview-connection" : ""}`}
                >
                  {calendarBusy
                    ? "◌ Connecting…"
                    : `${calendarStatus === "Calendar connected" ? "✓" : "○"} ${calendarStatus}`}
                </div>
              </section>
              <section className="notes panel">
                <div className="notes-heading">
                  <h2>Notes and Tasks</h2>
                  <button
                    aria-label={
                      showCompleted
                        ? "Hide completed tasks"
                        : "Show completed tasks"
                    }
                    aria-pressed={!showCompleted}
                    onClick={() => setShowCompleted(!showCompleted)}
                  >
                    ▾
                  </button>
                </div>
                <p className="notes-date">{longDate(selected)}</p>
                <form className="note-form" onSubmit={addNote}>
                  <span className="empty-circle" />
                  <input
                    value={noteText}
                    onChange={(e) => setNoteText(e.target.value)}
                    placeholder="Write here..."
                    aria-label="New note or task, press Enter to save"
                    disabled={!dataReady || busy}
                  />
                  <button
                    type="button"
                    className={`mode ${noteKind === "task" ? "active" : ""}`}
                    onClick={() => setNoteKind("task")}
                  >
                    (Task)
                  </button>
                  <button
                    type="button"
                    className={`mode ${noteKind === "note" ? "active" : ""}`}
                    onClick={() => setNoteKind("note")}
                  >
                    (Note)
                  </button>
                  <button type="submit" hidden>
                    Add
                  </button>
                </form>
                <div className="notes-list">
                  {visibleNotes.map((n) => (
                    <div
                      className={`note-row ${n.done ? "done" : ""}`}
                      key={n.id}
                    >
                      {n.kind === "task" ? (
                        <input
                          type="checkbox"
                          checked={n.done}
                          disabled={busy}
                          onChange={() => changeNote(n)}
                          aria-label={`Complete ${n.text}`}
                        />
                      ) : (
                        <span className="note-icon">≡</span>
                      )}
                      <span>{n.text}</span>
                      <button
                        className="delete-note"
                        aria-label={`Delete ${n.text}`}
                        disabled={busy}
                        onClick={() => changeNote(n, true)}
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              </section>
            </div>
            {(category !== "All" || search || links.length > 0) && (
              <section className="link-results">
                <h2>
                  {search
                    ? `Search results for “${search}”`
                    : `${category === "All" ? "Your" : category} links`}
                </h2>
                {filteredLinks.length ? (
                  <div className="link-grid">
                    {filteredLinks.map((l) => (
                      <a
                        key={l.id}
                        className="link-card"
                        href={l.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() =>
                          setOpenLinks((current) =>
                            current.some((o) => o.id === l.id)
                              ? current
                              : [...current, l],
                          )
                        }
                      >
                        <strong>{l.name} ↗</strong>
                        <span>{new URL(l.url).hostname}</span>
                        <small>{l.category}</small>
                      </a>
                    ))}
                  </div>
                ) : (
                  <div className="empty-state">
                    <p>
                      {search
                        ? "No matching links. Notes matching your search appear in the notes panel."
                        : `No links in ${category} yet.`}
                    </p>
                    <button onClick={() => dialog.current?.showModal()}>
                      + Add your first link
                    </button>
                  </div>
                )}
              </section>
            )}
          </main>
        </>
      )}
      <dialog
        ref={dialog}
        className={`link-dialog ${redesigned ? "new-dialog" : ""}`}
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current.close();
        }}
      >
        <form onSubmit={addLink}>
          <div className="modal-heading">
            <h2>{redesigned ? "Add to workspace" : "Add a link"}</h2>
            <button
              type="button"
              aria-label="Close dialog"
              onClick={() => dialog.current?.close()}
            >
              ×
            </button>
          </div>
          {redesigned && (
            <label>
              Type
              <select
                aria-label="Type"
                value={addType}
                onChange={(e) => setAddType(e.target.value)}
              >
                <option>Link</option>
                <option>Task</option>
                <option>Note</option>
              </select>
            </label>
          )}
          <label>
            {redesigned ? "Title" : "Name"}
            <input
              name="name"
              required
              maxLength={500}
              placeholder={redesigned ? "" : "e.g. Business email"}
              autoFocus
            />
          </label>
          {addType === "Link" && (
            <>
              <label>
                {redesigned ? "Website" : "URL"}
                <input name="url" type="url" required placeholder="https://" />
              </label>
              <label>
                Category
                <select
                  aria-label="Category"
                  name="category"
                  defaultValue={category === "All" ? "Accounting" : category}
                >
                  {categories.slice(1).map(([emoji, label]) => (
                    <option key={label} value={label}>
                      {redesigned ? "" : emoji + " "}
                      {label}
                    </option>
                  ))}
                </select>
              </label>
            </>
          )}
          <div className="dialog-actions">
            <button type="button" onClick={() => dialog.current?.close()}>
              Cancel
            </button>
            <button className="primary" disabled={busy}>
              {redesigned ? "Save" : "Add link"}
            </button>
          </div>
        </form>
      </dialog>
      {message && (
        <div className="toast" role="status">
          {message}
          <button
            onClick={() => setMessage("")}
            aria-label="Dismiss notification"
          >
            ×
          </button>
        </div>
      )}
      {!supabaseConfigured && !redesigned && (
        <span className="preview-label">LOCAL PREVIEW</span>
      )}
    </div>
  );
}
