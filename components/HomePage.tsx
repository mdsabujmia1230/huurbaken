"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { dict, type Lang } from "@/lib/i18n";
import { Icon, Stars, type IconName } from "@/components/icons";

/**
 * Huurbaken — bilingual (NL/EN) lead-generation page.
 * Language comes from the route (/nl or /en, see app/[lang]/page.tsx);
 * the switcher is real links so each language is crawlable.
 * Both forms POST to /api/leads (Supabase-backed, demo mode without keys).
 * One container grid everywhere (see .container in globals.css).
 */

type FormState = "idle" | "sending" | "success" | "error";

const CITIES = [
  "Amsterdam", "Rotterdam", "Utrecht", "Den Haag", "Eindhoven",
  "Groningen", "Zwolle", "Arnhem", "Breda", "Leiden",
];

const LOGO_MARK = (dark: boolean) => (
  <svg viewBox="0 0 96 96" aria-hidden="true">
    <rect width="96" height="96" rx="8" fill={dark ? "#1B3A2F" : "#FFFFFF"} />
    <path
      d="M24 70V40l24-18 24 18v30"
      fill="none"
      stroke={dark ? "#FFFFFF" : "#1B3A2F"}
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

export default function HomePage({ lang }: { lang: Lang }) {
  const [scrolled, setScrolled] = useState(false);
  const [showSticky, setShowSticky] = useState(false);
  const [leadInView, setLeadInView] = useState(false);

  // calculator
  const [rent, setRent] = useState(1200);
  const [units, setUnits] = useState(1);
  const [cityFactor, setCityFactor] = useState(1);
  const [condFactor, setCondFactor] = useState(1);
  const [shown, setShown] = useState(1200 * 12 * 20);

  // lead-form fields pre-filled from the calculator
  const [leadRent, setLeadRent] = useState("");
  const [leadUnits, setLeadUnits] = useState("");

  const [miniState, setMiniState] = useState<FormState>("idle");
  const [leadState, setLeadState] = useState<FormState>("idle");

  const t = useCallback((key: string) => dict[lang][key] ?? key, [lang]);
  const html = useCallback((key: string) => ({ __html: t(key) }), [t]);

  /* header shadow + sticky mobile CTA visibility */
  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 24);
      setShowSticky(window.scrollY > 640);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  /* hide sticky CTA while the lead form / footer is on screen */
  useEffect(() => {
    const targets = ["lead", "footer"]
      .map((id) => document.getElementById(id))
      .filter(Boolean) as HTMLElement[];
    if (!("IntersectionObserver" in window) || targets.length === 0) return;
    const visible = new Set<string>();
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) visible.add(e.target.id);
          else visible.delete(e.target.id);
        });
        setLeadInView(visible.size > 0);
      },
      { threshold: 0.08 },
    );
    targets.forEach((el) => io.observe(el));
    return () => io.disconnect();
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
      { threshold: 0.1, rootMargin: "0px 0px -6% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  /* calculator: annual rent x 20 x location x condition, animated */
  const target = Math.max(0, rent) * 12 * 20 * cityFactor * condFactor;
  const shownRef = useRef(1200 * 12 * 20);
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

  /* calculator CTA: pre-fill the lead form, then the #lead anchor scrolls */
  function prefillFromCalculator() {
    setLeadRent(rent > 0 ? String(rent) : "");
    setLeadUnits(
      units > 0
        ? lang === "en"
          ? `${units} unit${units === 1 ? "" : "s"}`
          : `${units} unit${units === 1 ? "" : "s"}`
        : "",
    );
  }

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
      form.reset();
      if (source === "lead_form") {
        setLeadRent("");
        setLeadUnits("");
      }
      setState("success");
    } catch {
      setState("error");
    }
  }

  const steps: [string, IconName, string, string][] = [
    ["01", "file-text", "s1h", "s1p"],
    ["02", "calculator", "s2h", "s2p"],
    ["03", "search", "s3h", "s3p"],
    ["04", "key", "s4h", "s4p"],
  ];

  const benefits: [IconName, string, string][] = [
    ["home", "b1h", "b1p"],
    ["euro", "b2h", "b2p"],
    ["wrench", "b3h", "b3p"],
    ["clock", "b4h", "b4p"],
    ["lock", "b5h", "b5p"],
  ];

  const types = [
    {
      img: "https://images.unsplash.com/photo-1605146769289-440113cc3d00?auto=format&fit=crop&w=900&q=80",
      alt: "alt_t1", h: "t1h", p: "t1p", tag: "t1tag",
    },
    {
      img: "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=900&q=80",
      alt: "alt_t2", h: "t2h", p: "t2p", tag: null,
    },
    {
      img: "https://images.unsplash.com/photo-1581858726788-75bc0f6a952d?auto=format&fit=crop&w=900&q=80",
      alt: "alt_t3", h: "t3h", p: "t3p", tag: null,
    },
    {
      img: "https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?auto=format&fit=crop&w=900&q=80",
      alt: "alt_t4", h: "t4h", p: "t4p", tag: null,
    },
  ] as const;

  const timeline = [
    ["tl1d", "tl1"], ["tl2d", "tl2"], ["tl3d", "tl3"],
    ["tl4d", "tl4"], ["tl5d", "tl5"],
  ] as const;

  const tenantPoints: [IconName, string, string][] = [
    ["file-text", "ten1h", "ten1p"],
    ["shield-check", "ten2h", "ten2p"],
    ["users", "ten3h", "ten3p"],
  ];

  const quotes = [
    ["J", "q1", "q1a"], ["B", "q2", "q2a"], ["V", "q3", "q3a"],
  ] as const;

  const faqs = [
    ["faq1q", "faq1a"], ["faq2q", "faq2a"], ["faq3q", "faq3a"],
    ["faq4q", "faq4a"], ["faq5q", "faq5a"], ["faq6q", "faq6a"],
  ] as const;

  const submitLabel = (state: FormState, idleKey: string) =>
    state === "sending" ? t("sending") : state === "success" ? t("sent") : t(idleKey);

  return (
    <>
      <a className="skip" href="#main">{t("skip")}</a>

      <header className={`header${scrolled ? " scrolled" : ""}`} id="header">
        <div className="container header-inner">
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
            <a className="head-phone" href="tel:+31101234567">
              <Icon name="phone" size={17} />
              <span>+31 (0)10 123 4567</span>
            </a>
            <div className="lang" role="group" aria-label="Language / Taal">
              {(["nl", "en"] as Lang[]).map((l) => (
                <Link
                  key={l}
                  href={`/${l}`}
                  className={lang === l ? "active" : undefined}
                  aria-current={lang === l ? "page" : undefined}
                  hrefLang={l}
                >
                  {l.toUpperCase()}
                </Link>
              ))}
            </div>
            <a className="btn btn-copper btn-small" href="#lead">
              <span>{t("nav_cta")}</span>
              <Icon name="arrow-right" size={18} className="arr" />
            </a>
          </div>
        </div>
      </header>

      <main id="main">
        {/* ============ HERO ============ */}
        <section className="hero" id="top">
          <div className="container hero-inner">
            <div className="hero-copy">
              <p className="eyebrow">{t("hero_eyebrow")}</p>
              <h1 dangerouslySetInnerHTML={html("hero_h1")} />
              <p className="lead">{t("hero_lead")}</p>
              <div className="hero-ctas">
                <a className="btn btn-copper" href="#callback">
                  <span>{t("hero_cta1")}</span>
                  <Icon name="arrow-right" size={19} className="arr" />
                </a>
                <a className="btn btn-ghost" href="#how">{t("hero_cta2")}</a>
              </div>
              <ul className="ticks">
                {["tick1", "tick2", "tick3"].map((k) => (
                  <li key={k}>
                    <span className="tick-icon" aria-hidden="true">
                      <Icon name="check" size={14} />
                    </span>
                    <span>{t(k)}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="hero-side">
              <figure className="hero-img">
                <Image
                  src="https://images.unsplash.com/photo-1534351590666-13e3e96b5017?auto=format&fit=crop&w=1120&q=80"
                  alt={t("alt_hero")}
                  width={1200}
                  height={800}
                  priority
                  sizes="(max-width: 900px) 100vw, 560px"
                />
                <figcaption className="hero-caption">
                  <strong>{t("chip_h")}.</strong> {t("chip_p")}
                </figcaption>
              </figure>
            </div>
          </div>
          <div className="container">
            <ul className="trust-bar">
              {["trust1", "trust2", "trust3", "trust4"].map((k) => (
                <li key={k}>
                  <Icon name="check" size={17} />
                  <span>{t(k)}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="cities" aria-hidden="true">
            <div className="container cities-track">
              {CITIES.map((city) => (
                <span key={city} className="city">
                  <span className="city-dot" />
                  {city}
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* ============ CALLBACK (separate from hero) ============ */}
        <section className="section callback-section" id="callback">
          <div className="container callback-grid">
            <div className="reveal sticky-intro">
              <p className="eyebrow">{t("mini_time")}</p>
              <h2>{t("mini_h")}</h2>
              <p className="sec-lead">{t("mini_p")}</p>
            </div>
              <form
                className="card lead-mini"
                noValidate
                onSubmit={(e) => submitLead(e, "mini_form", setMiniState)}
              >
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
                  className="btn btn-copper btn-block"
                  type="submit"
                  disabled={miniState === "sending" || miniState === "success"}
                >
                  {miniState === "success" && <Icon name="check" size={18} />}
                  <span>{submitLabel(miniState, "mini_btn")}</span>
                  {miniState === "idle" && (
                    <Icon name="arrow-right" size={18} className="arr" />
                  )}
                </button>
                <p className="fine">
                  <Icon name="lock" size={14} /> <span>{t("fine")}</span>
                </p>
                {miniState === "success" && (
                  <p className="success" role="status">{t("success_mini")}</p>
                )}
              </form>
          </div>
        </section>

        {/* ============ HOW ============ */}
        <section className="section" id="how">
          <div className="container">
            <div className="sec-head reveal">
              <p className="eyebrow">{t("how_eyebrow")}</p>
              <h2 dangerouslySetInnerHTML={html("how_h")} />
              <p className="sec-lead">{t("how_lead")}</p>
            </div>
            <div className="grid4 steps">
              {steps.map(([no, icon, h, p]) => (
                <article className="step reveal" key={no}>
                  <span className="step-no" aria-hidden="true">{no}</span>
                  <span className="step-icon" aria-hidden="true">
                    <Icon name={icon} size={24} />
                  </span>
                  <h3>{t(h)}</h3>
                  <p>{t(p)}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* ============ BENEFITS ============ */}
        <section className="section band">
          <div className="container split">
            <div className="reveal ben-copy">
              <p className="eyebrow">{t("ben_eyebrow")}</p>
              <h2 dangerouslySetInnerHTML={html("ben_h")} />
              <p className="lead">{t("ben_p")}</p>
              <figure className="ben-img">
                <Image
                  src="https://images.unsplash.com/photo-1493809842364-78817add7ffb?auto=format&fit=crop&w=1200&q=80"
                  alt={t("alt_ben")}
                  width={1000}
                  height={620}
                  loading="lazy"
                  sizes="(max-width: 900px) 100vw, 560px"
                />
                <figcaption>{t("ben_cap")}</figcaption>
              </figure>
              <a className="btn btn-copper" href="#lead">
                <span>{t("ben_btn")}</span>
                <Icon name="arrow-right" size={18} className="arr" />
              </a>
            </div>
            <ul className="benefits">
              {benefits.map(([icon, h, p]) => (
                <li className="reveal" key={h}>
                  <span className="ben-icon" aria-hidden="true">
                    <Icon name={icon} size={24} />
                  </span>
                  <div>
                    <h3>{t(h)}</h3>
                    <p>{t(p)}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* ============ SUITABLE / NOT + TENANTS ============ */}
        <section className="section" id="fit">
          <div className="container">
            <div className="sec-head reveal">
              <p className="eyebrow">{t("fit_eyebrow")}</p>
              <h2 dangerouslySetInnerHTML={html("fit_h")} />
              <p className="sec-lead">{t("fit_p")}</p>
            </div>
            <div className="fit-grid">
              <article className="fit-card fit-yes reveal">
                <h3>
                  <span className="fit-icon" aria-hidden="true">
                    <Icon name="check" size={20} />
                  </span>
                  {t("fit_yes_h")}
                </h3>
                <ul>
                  {["fit_y1", "fit_y2", "fit_y3", "fit_y4"].map((k) => (
                    <li key={k}>
                      <Icon name="check" size={18} />
                      <span>{t(k)}</span>
                    </li>
                  ))}
                </ul>
              </article>
              <article className="fit-card fit-no reveal">
                <h3>
                  <span className="fit-icon" aria-hidden="true">
                    <Icon name="scale" size={20} />
                  </span>
                  {t("fit_no_h")}
                </h3>
                <ul>
                  {["fit_n1", "fit_n2", "fit_n3"].map((k) => (
                    <li key={k}>
                      <Icon name="x" size={18} />
                      <span>{t(k)}</span>
                    </li>
                  ))}
                </ul>
              </article>
            </div>

            <div className="tenant-block reveal">
              <div className="tenant-head">
                <p className="eyebrow">{t("ten_eyebrow")}</p>
                <h2 dangerouslySetInnerHTML={html("ten_h")} />
              </div>
              <div className="grid3 tenant-grid">
                {tenantPoints.map(([icon, h, p]) => (
                  <article className="tenant-card" key={h}>
                    <span className="ben-icon" aria-hidden="true">
                      <Icon name={icon} size={24} />
                    </span>
                    <h3>{t(h)}</h3>
                    <p>{t(p)}</p>
                  </article>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ============ TYPES ============ */}
        <section className="section band" id="types">
          <div className="container">
            <div className="sec-head reveal">
              <p className="eyebrow">{t("types_eyebrow")}</p>
              <h2 dangerouslySetInnerHTML={html("types_h")} />
              <p className="sec-lead">{t("types_lead")}</p>
            </div>
            <div className="grid4 cards">
              {types.map((type) => (
                <article className="type reveal" key={type.h}>
                  <div className="type-img">
                    <Image
                      src={type.img}
                      alt={t(type.alt)}
                      width={800}
                      height={520}
                      loading="lazy"
                      sizes="(max-width: 560px) 100vw, (max-width: 1080px) 50vw, 285px"
                    />
                  </div>
                  <div className="type-body">
                    <h3 lang={lang}>{t(type.h)}</h3>
                    <p>{t(type.p)}</p>
                    <a href="#lead" className="type-link">
                      <span>{t("type_cta")}</span>
                      <Icon name="arrow-right" size={17} className="arr" />
                    </a>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* ============ CALCULATOR ============ */}
        <section className="section calc-section" id="calc">
          <div className="container split calc-grid">
            <div className="reveal calc-copy">
              <p className="eyebrow eyebrow-light">{t("calc_eyebrow")}</p>
              <h2 dangerouslySetInnerHTML={html("calc_h")} />
              <p className="lead">{t("calc_p")}</p>
              <div className="calc-result" aria-live="polite">
                <span>{t("calc_res_label")}</span>
                <strong>
                  {fmt(shown * 0.9)} – {fmt(shown * 1.1)}
                </strong>
                <div className="calc-range" aria-hidden="true">
                  <span className="calc-dash" />
                  <span className="calc-mid">{fmt(shown)}</span>
                  <span className="calc-dash" />
                </div>
                <small>{t("calc_note")}</small>
                <small className="calc-assump">{t("calc_assump")}</small>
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
                <span className="euro-input">
                  <span aria-hidden="true">€</span>
                  <input
                    type="number"
                    min={0}
                    step={50}
                    value={rent}
                    inputMode="numeric"
                    aria-label={t("c_rent")}
                    onChange={(e) => setRent(Math.max(0, Number(e.target.value) || 0))}
                  />
                </span>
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
              <a
                className="btn btn-copper btn-block"
                href="#lead"
                onClick={prefillFromCalculator}
              >
                <span>{t("calc_btn")}</span>
                <Icon name="arrow-right" size={18} className="arr" />
              </a>
              <p className="fine">{t("calc_fine")}</p>
            </form>
          </div>
        </section>

        {/* ============ TIMELINE ============ */}
        <section className="section">
          <div className="container">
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
          </div>
        </section>

        {/* ============ EXAMPLES + DOCUMENTS ============ */}
        <section className="section band" id="examples">
          <div className="container">
            <div className="sec-head reveal">
              <p className="eyebrow">{t("ex_eyebrow")}</p>
              <h2>{t("ex_h")}</h2>
              <p className="sec-lead">{t("ex_p")}</p>
            </div>
            <div className="grid3">
              {([
                ["home", "ex1t", "ex1d", "ex1o"],
                ["building", "ex2t", "ex2d", "ex2o"],
                ["key", "ex3t", "ex3d", "ex3o"],
              ] as [IconName, string, string, string][]).map(([icon, h, d, o]) => (
                <article className="example-card reveal" key={h}>
                  <span className="ben-icon" aria-hidden="true">
                    <Icon name={icon} size={24} />
                  </span>
                  <h3>{t(h)}</h3>
                  <p>{t(d)}</p>
                  <p className="example-outcome">{t(o)}</p>
                </article>
              ))}
            </div>
            <div className="doc-block reveal">
              <div>
                <p className="eyebrow">{t("doc_eyebrow")}</p>
                <h2>{t("doc_h")}</h2>
                <p className="sec-lead">{t("doc_p")}</p>
              </div>
              <ul className="doc-list">
                {["doc1", "doc2", "doc3"].map((k) => (
                  <li key={k}>
                    <Icon name="file-text" size={20} />
                    <span>{t(k)}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* ============ TESTIMONIALS ============ */}
        <section className="section" id="stories">
          <div className="container">
            <div className="sec-head reveal">
              <p className="eyebrow">{t("test_eyebrow")}</p>
              <h2 dangerouslySetInnerHTML={html("test_h")} />
            </div>
            <div className="grid3">
              {quotes.map(([initial, q, a]) => (
                <blockquote className="quote reveal" key={q}>
                  <Stars label="5 / 5" />
                  <p>{t(q)}</p>
                  <footer>
                    <span className="avatar" aria-hidden="true">{initial}</span>
                    <span>{t(a)}</span>
                  </footer>
                </blockquote>
              ))}
            </div>
          </div>
        </section>

        {/* ============ FAQ ============ */}
        <section className="section band" id="faq">
          <div className="container split faq-split">
            <div className="reveal faq-intro">
              <p className="eyebrow">FAQ</p>
              <h2 dangerouslySetInnerHTML={html("faq_h")} />
              <p className="lead">{t("faq_lead")}</p>
              <a className="btn btn-copper" href="#lead">
                <span>{t("faq_btn")}</span>
                <Icon name="arrow-right" size={18} className="arr" />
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
                    <span className="faq-icon" aria-hidden="true">
                      <Icon name="plus" size={16} />
                    </span>
                  </summary>
                  <p>{t(a)}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* ============ LEAD ============ */}
        <section className="section lead-section" id="lead">
          <div className="container split">
            <div className="reveal sticky-intro">
              <p className="eyebrow">{t("lead_eyebrow")}</p>
              <h2 dangerouslySetInnerHTML={html("lead_h")} />
              <p className="lead">{t("lead_p")}</p>
              <ul className="ticks">
                {["tick1", "tick2", "tick3"].map((k) => (
                  <li key={k}>
                    <span className="tick-icon" aria-hidden="true">
                      <Icon name="check" size={14} />
                    </span>
                    <span>{t(k)}</span>
                  </li>
                ))}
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
                  <input
                    name="rent"
                    type="number"
                    min={0}
                    step={50}
                    placeholder={t("ph_rent")}
                    inputMode="numeric"
                    value={leadRent}
                    onChange={(e) => setLeadRent(e.target.value)}
                  />
                </label>
                <label>
                  <span>{t("f_tenants")}</span>
                  <input
                    name="tenants"
                    placeholder={t("ph_tenants")}
                    value={leadUnits}
                    onChange={(e) => setLeadUnits(e.target.value)}
                  />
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
                {leadState === "success" && <Icon name="check" size={18} />}
                <span>{submitLabel(leadState, "lead_btn")}</span>
                {leadState === "idle" && (
                  <Icon name="arrow-right" size={18} className="arr" />
                )}
              </button>
              <p className="fine">
                <Icon name="lock" size={14} /> <span>{t("fine")}</span>
              </p>
              {leadState === "success" && (
                <p className="success" role="status">{t("success_lead")}</p>
              )}
            </form>
          </div>
        </section>
      </main>

      <footer className="footer" id="footer">
        <div className="container">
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
              <strong className="foot-h">{t("foot_contact")}</strong>
              <p>
                <a href="mailto:hello@huurbaken.example">hello@huurbaken.example</a>
                <br />
                <a href="tel:+31101234567">+31 (0)10 123 4567</a>
              </p>
            </div>
            <div>
              <strong className="foot-h">{t("foot_links")}</strong>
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
              <strong className="foot-h">{t("foot_area")}</strong>
              <p>{t("foot_area_p")}</p>
            </div>
            <div>
              <strong className="foot-h">{t("foot_legal")}</strong>
              <p>
                <a href="#faq">{t("foot_privacy")}</a>
                <br />
                <a href="#faq">{t("foot_terms")}</a>
                <br />
                {t("foot_disclaimer")}
              </p>
            </div>
          </div>
          <p className="foot-fine">
            © {new Date().getFullYear()} Huurbaken — <span>{t("foot_note")}</span>
          </p>
        </div>
      </footer>

      {/* sticky mobile CTA — hidden while lead form/footer is visible */}
      <div
        className={`sticky-cta${showSticky && !leadInView ? " show" : ""}`}
        aria-hidden={!(showSticky && !leadInView)}
      >
        <a className="btn btn-copper" href="#lead" tabIndex={showSticky && !leadInView ? 0 : -1}>
          <span>{t("sticky_cta")}</span>
          <Icon name="arrow-right" size={18} />
        </a>
        <a
          className="sticky-call"
          href="tel:+31101234567"
          aria-label={t("call_us")}
          tabIndex={showSticky && !leadInView ? 0 : -1}
        >
          <Icon name="phone" size={20} />
        </a>
      </div>
    </>
  );
}
