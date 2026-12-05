"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { dict, type Lang } from "@/lib/i18n";

/**
 * Huurbaken — bilingual (NL/EN) lead-generation page.
 * Design/CSS reused from the static build (app/globals.css);
 * copy lives in lib/i18n.ts (153 keys, both languages).
 * Both forms POST to /api/leads (Supabase-backed, demo mode without keys).
 */

type FormState = "idle" | "sending" | "success" | "error";

const CITIES = [
  "Rotterdam", "Utrecht", "Essen", "Groningen", "Dortmund",
  "Eindhoven", "Köln", "Zwolle", "Hannover", "Arnhem",
];

const LOGO_MARK = (dark: boolean) => (
  <svg viewBox="0 0 96 96" aria-hidden="true">
    <rect width="96" height="96" rx="22" fill={dark ? "#1B3A2F" : "#F7F3EC"} />
    <path
      d="M24 70V40l24-18 24 18v30"
      fill="none"
      stroke={dark ? "#F7F3EC" : "#1B3A2F"}
      strokeWidth="7"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M38 70V52h20v18"
      fill="none"
      stroke="#D9A441"
      strokeWidth="7"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="48" cy="39" r="4.5" fill="#D9A441" />
  </svg>
);

export default function Home() {
  const [lang, setLang] = useState<Lang>("nl");
  const [scrolled, setScrolled] = useState(false);
  const [progress, setProgress] = useState(0);
  const [showTop, setShowTop] = useState(false);

  // calculator
  const [rent, setRent] = useState(1200);
  const [units, setUnits] = useState(1);
  const [cityFactor, setCityFactor] = useState(1);
  const [condFactor, setCondFactor] = useState(1);
  const [shown, setShown] = useState(0);

  const [miniState, setMiniState] = useState<FormState>("idle");
  const [leadState, setLeadState] = useState<FormState>("idle");

  const t = useCallback(
    (key: string) => dict[lang][key] ?? dict.nl[key] ?? key,
    [lang],
  );
  const html = useCallback(
    (key: string) => ({ __html: t(key) }),
    [t],
  );

  /* language: restore + persist + document title/lang */
  useEffect(() => {
    try {
      const saved = localStorage.getItem("huurbaken-lang");
      if (saved === "en" || saved === "nl") setLang(saved);
    } catch {
      /* private mode */
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title =
      lang === "en"
        ? "Huurbaken — Sell your rented property directly, without hassle"
        : "Huurbaken — Verhuurde woning verkopen, direct en zonder gedoe";
    try {
      localStorage.setItem("huurbaken-lang", lang);
    } catch {
      /* ignore */
    }
  }, [lang]);

  /* header / progress / back-to-top */
  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 24);
      setShowTop(y > 900);
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(max > 0 ? Math.min(100, (y / max) * 100) : 0);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  /* reveal on scroll */
  useEffect(() => {
    const els = document.querySelectorAll(".reveal");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce || !("IntersectionObserver" in window)) {
      els.forEach((el) => el.classList.add("in"));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("in");
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -6% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  /* calculator: annual rent x 20 x location x condition, animated */
  const target = Math.max(0, rent) * 12 * 20 * cityFactor * condFactor;
  const shownRef = useRef(0);
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      shownRef.current = target;
      setShown(target);
      return;
    }
    const from = shownRef.current;
    const start = performance.now();
    const dur = 550;
    let raf = 0;
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      shownRef.current = from + (target - from) * eased;
      setShown(shownRef.current);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target]);

  const fmt = (n: number) =>
    "€ " +
    (Math.round(n / 1000) * 1000).toLocaleString(
      lang === "en" ? "en-GB" : "nl-NL",
    );
  const fillPct = Math.min(100, Math.max(0, ((rent - 300) / (10000 - 300)) * 100));

  /* forms -> POST /api/leads */
  async function submitLead(
    e: React.FormEvent<HTMLFormElement>,
    source: "mini_form" | "lead_form",
    setState: (s: FormState) => void,
  ) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    const get = (k: string) => String(data.get(k) ?? "").trim();

    const payload = {
      name: get("name"),
      email: get("email") || undefined,
      phone: get("phone"),
      propertyType: get("type") || undefined,
      city: get("city"),
      monthlyRent: get("rent") ? Number(get("rent")) : undefined,
      units: get("tenants") || undefined,
      message: get("message") || undefined,
      language: lang,
      source,
    };

    const emailOk =
      !payload.email || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email);
    const valid =
      payload.name && payload.phone && payload.city && emailOk &&
      (source === "mini_form" || payload.email);

    if (!valid) {
      setState("error");
      const bad = (["name", "phone", "email", "city"] as const)
        .map((k) => form.elements.namedItem(k) as HTMLInputElement | null)
        .find((el) => el && !el.value.trim());
      bad?.focus();
      return;
    }

    setState("sending");
    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        demo?: boolean;
      };
      if (!res.ok || !json.ok) throw new Error("lead failed");
      if (json.demo) {
        console.info("[huurbaken] lead accepted in demo mode (no Supabase keys yet)");
      }
      form.reset();
      setState("success");
    } catch {
      setState("error");
    }
  }

  const steps = [
    ["01", "✎", "s1h", "s1p"],
    ["02", "◷", "s2h", "s2p"],
    ["03", "⌂", "s3h", "s3p"],
    ["04", "✓", "s4h", "s4p"],
  ] as const;

  const benefits = [
    ["⌂", "b1h", "b1p"],
    ["€", "b2h", "b2p"],
    ["⚒", "b3h", "b3p"],
    ["◷", "b4h", "b4p"],
    ["🔒", "b5h", "b5p"],
  ] as const;

  const types = [
    {
      img: "https://images.unsplash.com/photo-1600566753086-00f18fb6b3ea?auto=format&fit=crop&w=900&q=80",
      alt: "alt_t1", h: "t1h", p: "t1p", tag: "t1tag",
    },
    {
      img: "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=900&q=80",
      alt: "alt_t2", h: "t2h", p: "t2p", tag: null,
    },
    {
      img: "https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=900&q=80",
      alt: "alt_t3", h: "t3h", p: "t3p", tag: null,
    },
    {
      img: "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=900&q=80",
      alt: "alt_t4", h: "t4h", p: "t4p", tag: null,
    },
  ] as const;

  const timeline = [
    ["tl1d", "tl1"], ["tl2d", "tl2"], ["tl3d", "tl3"],
    ["tl4d", "tl4"], ["tl5d", "tl5"],
  ] as const;

  const quotes = [
    ["J", "q1", "q1a"], ["B", "q2", "q2a"], ["V", "q3", "q3a"],
  ] as const;

  const faqs = [
    ["faq1q", "faq1a"], ["faq2q", "faq2a"], ["faq3q", "faq3a"],
    ["faq4q", "faq4a"], ["faq5q", "faq5a"], ["faq6q", "faq6a"],
  ] as const;

  return (
    <>
      <a className="skip" href="#main">{t("skip")}</a>
      <div className="progress" aria-hidden="true">
        <span style={{ width: `${progress}%` }} />
      </div>

      <header className={`header${scrolled ? " scrolled" : ""}`} id="header">
        <a className="brand" href="#top" aria-label="Huurbaken — home">
          <span className="mark" aria-hidden="true">{LOGO_MARK(true)}</span>
          <span className="brand-word">
            <strong>Huurbaken</strong>
            <small>{t("tagline")}</small>
          </span>
        </a>
        <nav className="nav" aria-label="Main">
          <a href="#how">{t("nav_how")}</a>
          <a href="#types">{t("nav_types")}</a>
          <a href="#calc">{t("nav_calc")}</a>
          <a href="#stories">{t("nav_stories")}</a>
          <a href="#faq">{t("nav_faq")}</a>
        </nav>
        <div className="head-actions">
          <div className="lang" role="group" aria-label="Language / Taal">
            {(["nl", "en"] as Lang[]).map((l) => (
              <button
                key={l}
                type="button"
                className={lang === l ? "active" : undefined}
                aria-pressed={lang === l}
                onClick={() => setLang(l)}
              >
                {l.toUpperCase()}
              </button>
            ))}
          </div>
          <a className="btn btn-small" href="#lead">
            <span>{t("nav_cta")}</span>
            <span className="arr" aria-hidden="true">→</span>
          </a>
        </div>
      </header>

      <main id="main">
        {/* ============ HERO ============ */}
        <section className="hero" id="top">
          <div className="hero-bg" aria-hidden="true" />
          <div className="hero-inner">
            <div className="hero-copy">
              <p className="badge reveal">
                <span className="dot" aria-hidden="true" />
                <span>{t("hero_badge")}</span>
              </p>
              <h1 className="reveal" dangerouslySetInnerHTML={html("hero_h1")} />
              <p className="lead reveal">{t("hero_lead")}</p>
              <div className="hero-ctas reveal">
                <a className="btn btn-copper" href="#lead">
                  <span>{t("hero_cta1")}</span>
                  <span className="arr" aria-hidden="true">→</span>
                </a>
                <a className="btn btn-ghost" href="#how">{t("hero_cta2")}</a>
              </div>
              <ul className="ticks reveal">
                <li>{t("tick1")}</li>
                <li>{t("tick2")}</li>
                <li>{t("tick3")}</li>
              </ul>
              <dl className="stats reveal">
                <div><dt>48<span>{t("stat_h")}</span></dt><dd>{t("stat1")}</dd></div>
                <div><dt>€0</dt><dd>{t("stat2")}</dd></div>
                <div><dt>100%</dt><dd>{t("stat3")}</dd></div>
                <div><dt>4–8</dt><dd>{t("stat4")}</dd></div>
              </dl>
            </div>

            <div className="hero-side reveal">
              <figure className="hero-img">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1400&q=80"
                  alt={t("alt_hero")}
                  fetchPriority="high"
                />
                <figcaption className="hero-chip">
                  <strong>{t("chip_h")}</strong>
                  <span>{t("chip_p")}</span>
                </figcaption>
              </figure>
              <form
                className="card lead-mini"
                noValidate
                onSubmit={(e) => submitLead(e, "mini_form", setMiniState)}
              >
                <div className="mini-head">
                  <h2>{t("mini_h")}</h2>
                  <span className="mini-time">{t("mini_time")}</span>
                </div>
                <p>{t("mini_p")}</p>
                <label>
                  <span>{t("f_name")}</span>
                  <input name="name" required autoComplete="name" placeholder={t("ph_name")} />
                </label>
                <div className="row2">
                  <label>
                    <span>{t("f_phone")}</span>
                    <input name="phone" required type="tel" autoComplete="tel" placeholder="+31 6 1234 5678" />
                  </label>
                  <label>
                    <span>{t("f_city")}</span>
                    <input name="city" required placeholder={t("ph_city")} />
                  </label>
                </div>
                {miniState === "error" && (
                  <p className="error" role="alert">{t("mini_error")}</p>
                )}
                <button
                  className="btn btn-block"
                  type="submit"
                  disabled={miniState === "sending" || miniState === "success"}
                >
                  <span>{miniState === "sending" ? t("sending") : miniState === "success" ? t("sent") : t("mini_btn")}</span>
                  <span className="arr" aria-hidden="true">→</span>
                </button>
                <p className="fine">
                  <span aria-hidden="true">🔒</span> <span>{t("fine")}</span>
                </p>
                {miniState === "success" && (
                  <p className="success" role="status">{t("success_mini")}</p>
                )}
              </form>
            </div>
          </div>
          <div className="cities" aria-hidden="true">
            <div className="cities-track">
              {[...CITIES, ...CITIES].map((city, i) => (
                <span key={i} style={{ display: "contents" }}>
                  <span>{city}</span>
                  <i>◆</i>
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* ============ HOW ============ */}
        <section className="section" id="how">
          <div className="sec-head reveal">
            <p className="eyebrow">{t("how_eyebrow")}</p>
            <h2 dangerouslySetInnerHTML={html("how_h")} />
            <p className="sec-lead">{t("how_lead")}</p>
          </div>
          <div className="grid4 steps">
            {steps.map(([no, icon, h, p]) => (
              <article className="step reveal" key={no}>
                <span className="step-no">{no}</span>
                <span className="step-icon" aria-hidden="true">{icon}</span>
                <h3>{t(h)}</h3>
                <p>{t(p)}</p>
              </article>
            ))}
          </div>
        </section>

        {/* ============ BENEFITS ============ */}
        <section className="section band">
          <div className="split">
            <div className="reveal">
              <p className="eyebrow">{t("ben_eyebrow")}</p>
              <h2 dangerouslySetInnerHTML={html("ben_h")} />
              <p className="lead">{t("ben_p")}</p>
              <figure className="ben-img">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1200&q=80"
                  alt={t("alt_ben")}
                  loading="lazy"
                />
                <figcaption>{t("ben_cap")}</figcaption>
              </figure>
              <a className="btn" href="#lead">
                <span>{t("ben_btn")}</span>
                <span className="arr" aria-hidden="true">→</span>
              </a>
            </div>
            <ul className="benefits">
              {benefits.map(([icon, h, p]) => (
                <li className="reveal" key={h}>
                  <span className="ben-icon" aria-hidden="true">{icon}</span>
                  <div>
                    <strong>{t(h)}</strong>
                    <span>{t(p)}</span>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* ============ TYPES ============ */}
        <section className="section" id="types">
          <div className="sec-head reveal">
            <p className="eyebrow">{t("types_eyebrow")}</p>
            <h2 dangerouslySetInnerHTML={html("types_h")} />
            <p className="sec-lead">{t("types_lead")}</p>
          </div>
          <div className="grid4 cards">
            {types.map((type) => (
              <article className="type reveal" key={type.h}>
                <div className="type-img">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={type.img} alt={t(type.alt)} loading="lazy" />
                  {type.tag && <span className="type-tag">{t(type.tag)}</span>}
                </div>
                <div className="type-body">
                  <h3>{t(type.h)}</h3>
                  <p>{t(type.p)}</p>
                  <a href="#lead" className="type-link">
                    <span>{t("type_cta")}</span>
                    <span className="arr" aria-hidden="true">→</span>
                  </a>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* ============ CALCULATOR ============ */}
        <section className="section calc-section" id="calc">
          <div className="split">
            <div className="reveal">
              <p className="eyebrow">{t("calc_eyebrow")}</p>
              <h2 dangerouslySetInnerHTML={html("calc_h")} />
              <p className="lead">{t("calc_p")}</p>
              <div className="calc-result" aria-live="polite">
                <span>{t("calc_res_label")}</span>
                <strong>{shown ? fmt(shown) : "€ 0"}</strong>
                <div className="calc-range">
                  <span>{fmt(shown * 0.9)}</span>
                  <span className="calc-dash" aria-hidden="true" />
                  <span>{fmt(shown * 1.1)}</span>
                </div>
                <small>{t("calc_note")}</small>
              </div>
            </div>
            <form className="card calc-form reveal" onSubmit={(e) => e.preventDefault()}>
              <label>
                <span className="label-row">
                  <span>{t("c_rent")}</span>
                  <output>
                    {"€ " + rent.toLocaleString(lang === "en" ? "en-GB" : "nl-NL")}
                  </output>
                </span>
                <input
                  type="range"
                  min={300}
                  max={10000}
                  step={50}
                  value={Math.min(10000, Math.max(300, rent || 300))}
                  aria-label={t("c_rent")}
                  style={{ "--fill": `${fillPct}%` } as React.CSSProperties}
                  onChange={(e) => setRent(Number(e.target.value))}
                />
                <input
                  type="number"
                  min={0}
                  step={50}
                  value={rent}
                  inputMode="numeric"
                  onChange={(e) => setRent(Math.max(0, Number(e.target.value) || 0))}
                />
              </label>
              <label>
                <span>{t("c_units")}</span>
                <input
                  type="number"
                  min={1}
                  step={1}
                  value={units}
                  inputMode="numeric"
                  onChange={(e) => setUnits(Math.max(1, Number(e.target.value) || 1))}
                />
              </label>
              <label>
                <span>{t("c_city")}</span>
                <select
                  value={cityFactor}
                  onChange={(e) => setCityFactor(Number(e.target.value))}
                >
                  <option value={1.15}>{t("c_city1")}</option>
                  <option value={1}>{t("c_city2")}</option>
                  <option value={0.88}>{t("c_city3")}</option>
                </select>
              </label>
              <label>
                <span>{t("c_cond")}</span>
                <select
                  value={condFactor}
                  onChange={(e) => setCondFactor(Number(e.target.value))}
                >
                  <option value={1.08}>{t("c_cond1")}</option>
                  <option value={1}>{t("c_cond2")}</option>
                  <option value={0.85}>{t("c_cond3")}</option>
                </select>
              </label>
              <a className="btn btn-copper btn-block" href="#lead">
                <span>{t("calc_btn")}</span>
                <span className="arr" aria-hidden="true">→</span>
              </a>
              <p className="fine">{t("calc_fine")}</p>
            </form>
          </div>
        </section>

        {/* ============ TIMELINE ============ */}
        <section className="section">
          <div className="sec-head reveal">
            <p className="eyebrow">{t("tl_eyebrow")}</p>
            <h2 dangerouslySetInnerHTML={html("tl_h")} />
          </div>
          <ol className="timeline">
            {timeline.map(([d, label]) => (
              <li className="reveal" key={d}>
                <span className="tl-dot" aria-hidden="true" />
                <strong>{t(d)}</strong>
                <span>{t(label)}</span>
              </li>
            ))}
          </ol>
        </section>

        {/* ============ TESTIMONIALS ============ */}
        <section className="section band" id="stories">
          <div className="sec-head reveal">
            <p className="eyebrow">{t("test_eyebrow")}</p>
            <h2 dangerouslySetInnerHTML={html("test_h")} />
          </div>
          <div className="grid3">
            {quotes.map(([initial, q, a]) => (
              <blockquote className="quote reveal" key={q}>
                <div className="stars" aria-label="5 / 5">★★★★★</div>
                <p>{t(q)}</p>
                <footer>
                  <span className="avatar" aria-hidden="true">{initial}</span>
                  <span>{t(a)}</span>
                </footer>
              </blockquote>
            ))}
          </div>
        </section>

        {/* ============ FAQ ============ */}
        <section className="section" id="faq">
          <div className="split faq-split">
            <div className="reveal">
              <p className="eyebrow">FAQ</p>
              <h2 dangerouslySetInnerHTML={html("faq_h")} />
              <p className="lead">{t("faq_lead")}</p>
              <a className="btn" href="#lead">
                <span>{t("faq_btn")}</span>
                <span className="arr" aria-hidden="true">→</span>
              </a>
            </div>
            <div className="faq reveal">
              {faqs.map(([q, a]) => (
                <details
                  key={q}
                  onToggle={(e) => {
                    const el = e.currentTarget;
                    if (el.open) {
                      el.parentElement
                        ?.querySelectorAll("details[open]")
                        .forEach((o) => {
                          if (o !== el) (o as HTMLDetailsElement).open = false;
                        });
                    }
                  }}
                >
                  <summary>
                    <span>{t(q)}</span>
                    <span className="faq-icon" aria-hidden="true" />
                  </summary>
                  <p>{t(a)}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* ============ LEAD ============ */}
        <section className="section lead-section" id="lead">
          <div className="lead-bg" aria-hidden="true" />
          <div className="split">
            <div className="reveal">
              <p className="eyebrow">{t("lead_eyebrow")}</p>
              <h2 dangerouslySetInnerHTML={html("lead_h")} />
              <p className="lead">{t("lead_p")}</p>
              <ul className="ticks ticks-light">
                <li>{t("tick1")}</li>
                <li>{t("tick2")}</li>
                <li>{t("tick3")}</li>
              </ul>
              <div className="lead-contact">
                <span>{t("lead_or")}</span>
                <a href="mailto:hello@huurbaken.example">hello@huurbaken.example</a>
                <a href="tel:+31101234567">+31 (0)10 123 4567</a>
              </div>
            </div>
            <form
              className="card lead-form reveal"
              noValidate
              onSubmit={(e) => submitLead(e, "lead_form", setLeadState)}
            >
              <h3>{t("lead_form_h")}</h3>
              <div className="row2">
                <label>
                  <span>{t("f_name")}</span>
                  <input name="name" required autoComplete="name" placeholder={t("ph_name")} />
                </label>
                <label>
                  <span>{t("f_phone")}</span>
                  <input name="phone" required type="tel" autoComplete="tel" placeholder="+31 6 1234 5678" />
                </label>
              </div>
              <label>
                <span>{t("f_email")}</span>
                <input name="email" required type="email" autoComplete="email" placeholder="u@voorbeeld.nl" />
              </label>
              <div className="row2">
                <label>
                  <span>{t("f_type")}</span>
                  <select name="type" required defaultValue="home">
                    <option value="home">{t("t1h")}</option>
                    <option value="building">{t("t2h")}</option>
                    <option value="fixer">{t("t3h")}</option>
                    <option value="mixed">{t("t4h")}</option>
                  </select>
                </label>
                <label>
                  <span>{t("f_city")}</span>
                  <input name="city" required placeholder={t("ph_city")} />
                </label>
              </div>
              <div className="row2">
                <label>
                  <span>{t("f_rent")}</span>
                  <input name="rent" type="number" min={0} step={50} placeholder="1200" inputMode="numeric" />
                </label>
                <label>
                  <span>{t("f_tenants")}</span>
                  <input name="tenants" placeholder={t("ph_tenants")} />
                </label>
              </div>
              <label>
                <span>{t("f_msg")}</span>
                <textarea name="message" rows={4} placeholder={t("ph_msg")} />
              </label>
              {leadState === "error" && (
                <p className="error" role="alert">{t("form_error")}</p>
              )}
              <button
                className="btn btn-copper btn-block"
                type="submit"
                disabled={leadState === "sending" || leadState === "success"}
              >
                <span>{leadState === "sending" ? t("sending") : leadState === "success" ? t("sent") : t("lead_btn")}</span>
                <span className="arr" aria-hidden="true">→</span>
              </button>
              <p className="fine">
                <span aria-hidden="true">🔒</span> <span>{t("fine")}</span>
              </p>
              {leadState === "success" && (
                <p className="success" role="status">{t("success_lead")}</p>
              )}
            </form>
          </div>
        </section>
      </main>

      <footer className="footer">
        <div className="foot-grid">
          <div className="foot-brand">
            <a className="brand brand-light" href="#top" aria-label="Huurbaken — home">
              <span className="mark" aria-hidden="true">{LOGO_MARK(false)}</span>
              <span className="brand-word">
                <strong>Huurbaken</strong>
                <small>{t("tagline")}</small>
              </span>
            </a>
            <p>{t("foot_p")}</p>
          </div>
          <div>
            <strong>{t("foot_contact")}</strong>
            <p>
              <a href="mailto:hello@huurbaken.example">hello@huurbaken.example</a>
              <br />
              <a href="tel:+31101234567">+31 (0)10 123 4567</a>
            </p>
          </div>
          <div>
            <strong>{t("foot_links")}</strong>
            <p>
              <a href="#how">{t("nav_how")}</a>
              <br />
              <a href="#types">{t("nav_types")}</a>
              <br />
              <a href="#calc">{t("nav_calc")}</a>
              <br />
              <a href="#lead">{t("nav_cta")}</a>
            </p>
          </div>
          <div>
            <strong>{t("foot_promise")}</strong>
            <p>{t("foot_promise_p")}</p>
          </div>
        </div>
        <div className="foot-word" aria-hidden="true">Huurbaken</div>
        <p className="fine foot-fine">
          © {new Date().getFullYear()} Huurbaken — <span>{t("foot_note")}</span>
        </p>
      </footer>
      <a
        className={`to-top${showTop ? " show" : ""}`}
        href="#top"
        aria-label="Back to top"
      >
        ↑
      </a>
    </>
  );
}
