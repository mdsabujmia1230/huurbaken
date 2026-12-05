"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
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
type FieldErrors = Partial<Record<string, string>>;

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

  // hero mini valuation
  const [heroRent, setHeroRent] = useState(1200);

  const [miniState, setMiniState] = useState<FormState>("idle");
  const [leadState, setLeadState] = useState<FormState>("idle");
  const [miniErrors, setMiniErrors] = useState<FieldErrors>({});
  const [leadErrors, setLeadErrors] = useState<FieldErrors>({});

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

  /* hero mini valuation: annual rent x 20, range ±10%, rounded to €1,000 */
  const heroMoney = (n: number) =>
    `€${n.toLocaleString(lang === "en" ? "en-GB" : "nl-NL")}`;
  const heroMidpoint = heroRent * 12 * 20;
  const heroLow = Math.round((heroMidpoint * 0.9) / 1000) * 1000;
  const heroHigh = Math.round((heroMidpoint * 1.1) / 1000) * 1000;
  const heroFillPct = ((heroRent - 500) / (5000 - 500)) * 100;

  /* inline validation: returns an i18n error key, or null when valid */
  function validateField(name: string, value: string): string | null {
    const v = value.trim();
    if (["name", "phone", "email", "city", "type"].includes(name) && !v) {
      return "err_required";
    }
    if (name === "email" && v && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) {
      return "err_email";
    }
    if (name === "phone" && v) {
      const digits = v.replace(/\D/g, "");
      if (!/^[+()\-.\s\d]+$/.test(v) || digits.length < 8 || digits.length > 15) {
        return "err_phone";
      }
    }
    return null;
  }

  function fieldBlur(
    e: React.FocusEvent<HTMLInputElement | HTMLSelectElement>,
    setErrors: React.Dispatch<React.SetStateAction<FieldErrors>>,
  ) {
    const { name, value } = e.currentTarget;
    const err = validateField(name, value);
    setErrors((prev) => ({ ...prev, [name]: err ?? undefined }));
  }

  function fieldChange(
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>,
    errors: FieldErrors,
    setErrors: React.Dispatch<React.SetStateAction<FieldErrors>>,
  ) {
    const { name, value } = e.currentTarget;
    if (!errors[name]) return;
    const err = validateField(name, value);
    setErrors((prev) => ({ ...prev, [name]: err ?? undefined }));
  }

  const fieldError = (id: string, errors: FieldErrors, name: string) =>
    errors[name] ? (
      <span className="field-error" id={id} role="alert">
        {t(errors[name] as string)}
      </span>
    ) : null;

  const reqMark = (
    <span className="req" aria-hidden="true">
      {" *"}
    </span>
  );

  /* forms -> POST /api/leads */
  async function submitLead(
    e: React.FormEvent<HTMLFormElement>,
    source: "mini_form" | "lead_form",
    setState: (s: FormState) => void,
    setErrors: React.Dispatch<React.SetStateAction<FieldErrors>>,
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

    const requiredFields =
      source === "mini_form"
        ? ["name", "phone", "city"]
        : ["name", "phone", "email", "type", "city"];
    const errors: FieldErrors = {};
    for (const k of requiredFields) {
      const err = validateField(k, get(k));
      if (err) errors[k] = err;
    }
    setErrors(errors);
    if (Object.keys(errors).length > 0) {
      const first = requiredFields.find((k) => errors[k]);
      const el = first
        ? (form.elements.namedItem(first) as HTMLElement | null)
        : null;
      el?.focus();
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
      setErrors({});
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
      img: "https://images.unsplash.com/photo-1534351590666-13e3e96b5017?auto=format&fit=crop&w=900&q=80",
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
      img: "https://images.unsplash.com/photo-1467269204594-9661b134dd2b?auto=format&fit=crop&w=900&q=80",
      alt: "alt_t4", h: "t4h", p: "t4p", tag: null,
    },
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
    ["faq7q", "faq7a"], ["faq8q", "faq8a"], ["faq9q", "faq9a"],
    ["faq10q", "faq10a"], ["faq11q", "faq11a"],
  ] as const;

  const submitLabel = (state: FormState, idleKey: string) =>
    state === "sending" ? t("sending") : state === "success" ? t("sent") : t(idleKey);

  return (
    <>
      <a className="skip" href="#main">{t("skip")}</a>

      <header className={`header${scrolled ? " scrolled" : ""}`} id="header">
        <div className="container header-inner">
          <a className="brand" href="#top" aria-label="Huurbaken — home">
            <span className="mark" aria-hidden="true">{LOGO_MARK(scrolled)}</span>
            <span className="brand-word">
              <strong>Huurbaken</strong>
            </span>
          </a>
          <nav className="nav" aria-label="Main">
            <a href="#how">{t("nav_how")}</a>
            <a href="#types">{t("nav_types")}</a>
            <a href="#callback">{t("nav_calc")}</a>
            <a href="#stories">{t("nav_stories")}</a>
            <a href="#faq">{t("nav_faq")}</a>
          </nav>
          <div className="head-actions">
            <a className="head-phone" href="tel:+31101234567" aria-label="+31 (0) 10 123 4567" title="+31 (0) 10 123 4567">
              <Icon name="phone" size={18} />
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
        {/* ============ HERO (full-background photo) ============ */}
        <section className="hero" id="top">
          <div className="hero-bg" aria-hidden="true">
            <Image
              src="https://images.unsplash.com/photo-1512470876302-972faa2aa9a4?auto=format&fit=crop&w=1600&q=70"
              alt=""
              fill
              priority
              fetchPriority="high"
              sizes="100vw"
            />
            <div className="hero-overlay" />
          </div>
          <div className="container hero-inner">
            <div className="hero-copy">
              <p className="eyebrow eyebrow-light">{t("hero_eyebrow")}</p>
              <h1 dangerouslySetInnerHTML={html("hero_h1")} />
              <p className="lead">{t("hero_lead")}</p>
              <div className="hero-ctas">
                <a className="btn btn-copper" href="#callback">
                  <span>{t("hero_cta1")}</span>
                  <Icon name="arrow-right" size={19} className="arr" />
                </a>
                <a className="btn btn-outline-light" href="#how">{t("hero_cta2")}</a>
              </div>
            </div>

            <aside className="hero-valuation" aria-labelledby="hero-valuation-title">
              <p className="eyebrow">{t("hero_val_eyebrow")}</p>
              <h2 id="hero-valuation-title">{t("hero_val_title")}</h2>

              <div className="hero-val-control">
                <div className="label-row">
                  <label htmlFor="hero-rent">{t("hero_val_rent")}</label>
                  <output htmlFor="hero-rent">{heroMoney(heroRent)}</output>
                </div>
                <input
                  id="hero-rent"
                  type="range"
                  min={500}
                  max={5000}
                  step={50}
                  value={heroRent}
                  aria-valuetext={heroMoney(heroRent)}
                  onChange={(e) => setHeroRent(Number(e.target.value))}
                  style={{ "--fill": `${heroFillPct}%` } as React.CSSProperties}
                />
                <div className="hero-val-scale" aria-hidden="true">
                  <span>{heroMoney(500)}</span>
                  <span>{heroMoney(5000)}</span>
                </div>
              </div>

              <div className="hero-val-result">
                <span>{t("hero_val_result")}</span>
                <strong aria-live="polite">
                  {heroMoney(heroLow)}{lang === "en" ? "–" : " – "}{heroMoney(heroHigh)}
                </strong>
              </div>

              <p className="hero-val-note">{t("hero_val_note")}</p>
              <a className="btn btn-copper hero-val-cta" href="#callback">
                <span>{t("hero_val_cta")}</span>
                <Icon name="arrow-right" size={18} className="arr" />
              </a>
              <p className="hero-val-fine">{t("hero_val_fine")}</p>
            </aside>
          </div>
          <div className="container hero-foot">
            <ul className="trust-bar">
              {["trust1", "trust2", "trust3", "trust4"].map((k) => (
                <li key={k}>
                  <Icon name="check" size={17} />
                  <span>{t(k)}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* ============ CALLBACK (separate from hero) ============ */}
        <section className="section" id="callback">
          <div className="container">
            <div className="sec-head reveal">
              <div className="sec-head-main">
                <p className="eyebrow">{t("mini_time")}</p>
                <h2>{t("mini_h")}</h2>
              </div>
              <p className="sec-lead">{t("mini_p")}</p>
            </div>
            <div className="callback-grid">
            <div className="reveal sticky-intro">
              <ul className="ticks callback-ticks">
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
              <form
                className="card lead-mini"
                noValidate
                onSubmit={(e) => submitLead(e, "mini_form", setMiniState, setMiniErrors)}
              >
                <label>
                  <span>{t("f_name")}{reqMark}</span>
                  <input name="name" required aria-required="true" autoComplete="name" placeholder={t("ph_name")}
                    aria-invalid={!!miniErrors.name} aria-describedby={miniErrors.name ? "mini-name-error" : undefined}
                    onBlur={(e) => fieldBlur(e, setMiniErrors)}
                    onChange={(e) => fieldChange(e, miniErrors, setMiniErrors)} />
                  {fieldError("mini-name-error", miniErrors, "name")}
                </label>
                <div className="row2">
                  <label>
                    <span>{t("f_phone")}{reqMark}</span>
                    <input name="phone" required aria-required="true" type="tel" autoComplete="tel" placeholder="+31 6 1234 5678"
                      aria-invalid={!!miniErrors.phone} aria-describedby={miniErrors.phone ? "mini-phone-error" : undefined}
                      onBlur={(e) => fieldBlur(e, setMiniErrors)}
                      onChange={(e) => fieldChange(e, miniErrors, setMiniErrors)} />
                    {fieldError("mini-phone-error", miniErrors, "phone")}
                  </label>
                  <label>
                    <span>{t("f_city")}{reqMark}</span>
                    <input name="city" required aria-required="true" placeholder={t("ph_city")}
                      aria-invalid={!!miniErrors.city} aria-describedby={miniErrors.city ? "mini-city-error" : undefined}
                      onBlur={(e) => fieldBlur(e, setMiniErrors)}
                      onChange={(e) => fieldChange(e, miniErrors, setMiniErrors)} />
                    {fieldError("mini-city-error", miniErrors, "city")}
                  </label>
                </div>
                {miniState === "error" && (
                  <p className="error" role="alert">{t("mini_error")}</p>
                )}
                <div className="form-actions">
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
                <p className="fine form-no-docs">{t("form_no_docs")}</p>
                </div>
                {miniState === "success" && (
                  <p className="success" role="status">{t("success_mini")}</p>
                )}
              </form>
            </div>
          </div>
        </section>

        {/* ============ HOW ============ */}
        <section className="section band" id="how">
          <div className="container">
            <div className="sec-head reveal">
              <div className="sec-head-main">
                <p className="eyebrow">{t("how_eyebrow")}</p>
                <h2 dangerouslySetInnerHTML={html("how_h")} />
              </div>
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
        <section className="section">
          <div className="container">
            <div className="sec-head reveal">
              <div className="sec-head-main">
                <p className="eyebrow">{t("ben_eyebrow")}</p>
                <h2 dangerouslySetInnerHTML={html("ben_h")} />
              </div>
              <p className="sec-lead">{t("ben_p")}</p>
            </div>
            <div className="split ben-split">
            <div className="reveal ben-copy">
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
          </div>
        </section>

        {/* ============ SUITABLE / NOT + TENANTS ============ */}
        <section className="section band" id="fit">
          <div className="container">
            <div className="sec-head reveal">
              <div className="sec-head-main">
                <p className="eyebrow">{t("fit_eyebrow")}</p>
                <h2 dangerouslySetInnerHTML={html("fit_h")} />
              </div>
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
                  {["fit_n1", "fit_n2", "fit_n3", "fit_n4"].map((k) => (
                    <li key={k}>
                      <Icon name="x" size={18} />
                      <span>{t(k)}</span>
                    </li>
                  ))}
                </ul>
              </article>
            </div>

            <div className="tenant-block reveal">
              <div className="sec-head tenant-head">
                <div className="sec-head-main">
                  <p className="eyebrow">{t("ten_eyebrow")}</p>
                  <h2 dangerouslySetInnerHTML={html("ten_h")} />
                </div>
                <p className="sec-lead">{t("ten_lead")}</p>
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
        <section className="section" id="types">
          <div className="container">
            <div className="sec-head reveal">
              <div className="sec-head-main">
                <p className="eyebrow">{t("types_eyebrow")}</p>
                <h2 dangerouslySetInnerHTML={html("types_h")} />
              </div>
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

        {/* ============ EXAMPLES + DOCUMENTS ============ */}
        <section className="section" id="examples">
          <div className="container">
            <div className="sec-head reveal">
              <div className="sec-head-main">
                <p className="eyebrow">{t("ex_eyebrow")}</p>
                <h2>{t("ex_h")}</h2>
              </div>
              <p className="sec-lead">{t("ex_p")}</p>
            </div>
            <div className="grid3">
              {([
                ["https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=900&q=80", "alt_ex1", "ex1t", "ex1d", "ex1rent", "ex1ind", "ex1o"],
                ["https://images.unsplash.com/photo-1513584684374-8bab748fbf90?auto=format&fit=crop&w=900&q=80", "alt_ex2", "ex2t", "ex2d", "ex2rent", "ex2ind", "ex2o"],
                ["https://images.unsplash.com/photo-1568605114967-8130f3a36994?auto=format&fit=crop&w=900&q=80", "alt_ex3", "ex3t", "ex3d", "ex3rent", "ex3ind", "ex3o"],
              ] as const).map(([img, alt, h, d, rentKey, indKey, o]) => (
                <article className="example-card reveal" key={h}>
                  <div className="example-img">
                    <Image src={img} alt={t(alt)} width={800} height={500} loading="lazy"
                      sizes="(max-width: 900px) 100vw, 385px" />
                  </div>
                  <div className="example-body">
                    <h3>{t(h)}</h3>
                    <p>{t(d)}</p>
                    <dl className="example-facts">
                      <div><dt>{t("ex_rent")}</dt><dd>{t(rentKey)}</dd></div>
                      <div><dt>{t("ex_ind")}</dt><dd>{t(indKey)}</dd></div>
                    </dl>
                    <p className="example-outcome">{t(o)}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* ============ TESTIMONIALS ============ */}
        <section className="section band" id="stories">
          <div className="container">
            <div className="sec-head reveal">
              <div className="sec-head-main">
                <p className="eyebrow">{t("test_eyebrow")}</p>
                <h2 dangerouslySetInnerHTML={html("test_h")} />
              </div>
              <p className="sec-lead">{t("test_lead")}</p>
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
        <section className="section" id="faq">
          <div className="container">
            <div className="sec-head reveal">
              <div className="sec-head-main">
                <p className="eyebrow">FAQ</p>
                <h2 dangerouslySetInnerHTML={html("faq_h")} />
              </div>
              <p className="sec-lead">{t("faq_lead")}</p>
            </div>
            <div className="split faq-split">
            <div className="reveal faq-intro">
              <a className="btn btn-copper" href="#lead">
                <span>{t("faq_btn")}</span>
                <Icon name="arrow-right" size={18} className="arr" />
              </a>
              <div className="faq-contact">
                <span>{t("lead_or")}</span>
                <a href="mailto:hello@huurbaken.example">hello@huurbaken.example</a>
                <a href="tel:+31101234567">+31 (0)10 123 4567</a>
              </div>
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
          </div>
        </section>

        {/* ============ LEAD ============ */}
        <section className="section band" id="lead">
          <div className="container">
            <div className="sec-head reveal">
              <div className="sec-head-main">
                <p className="eyebrow">{t("lead_eyebrow")}</p>
                <h2 dangerouslySetInnerHTML={html("lead_h")} />
              </div>
              <p className="sec-lead">{t("lead_p")}</p>
            </div>
            <div className="split">
            <div className="reveal sticky-intro">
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
              onSubmit={(e) => submitLead(e, "lead_form", setLeadState, setLeadErrors)}
            >
              <h3>{t("lead_form_h")}</h3>
              <div className="row2">
                <label>
                  <span>{t("f_name")}{reqMark}</span>
                  <input name="name" required aria-required="true" autoComplete="name" placeholder={t("ph_name")}
                    aria-invalid={!!leadErrors.name} aria-describedby={leadErrors.name ? "lead-name-error" : undefined}
                    onBlur={(e) => fieldBlur(e, setLeadErrors)}
                    onChange={(e) => fieldChange(e, leadErrors, setLeadErrors)} />
                  {fieldError("lead-name-error", leadErrors, "name")}
                </label>
                <label>
                  <span>{t("f_phone")}{reqMark}</span>
                  <input name="phone" required aria-required="true" type="tel" autoComplete="tel" placeholder="+31 6 1234 5678"
                    aria-invalid={!!leadErrors.phone} aria-describedby={leadErrors.phone ? "lead-phone-error" : undefined}
                    onBlur={(e) => fieldBlur(e, setLeadErrors)}
                    onChange={(e) => fieldChange(e, leadErrors, setLeadErrors)} />
                  {fieldError("lead-phone-error", leadErrors, "phone")}
                </label>
              </div>
              <label>
                <span>{t("f_email")}{reqMark}</span>
                <input name="email" required aria-required="true" type="email" autoComplete="email" placeholder={t("ph_email")}
                  aria-invalid={!!leadErrors.email} aria-describedby={leadErrors.email ? "lead-email-error" : undefined}
                  onBlur={(e) => fieldBlur(e, setLeadErrors)}
                  onChange={(e) => fieldChange(e, leadErrors, setLeadErrors)} />
                {fieldError("lead-email-error", leadErrors, "email")}
              </label>
              <div className="row2">
                <label>
                  <span>{t("f_type")}{reqMark}</span>
                  <select name="type" required aria-required="true" defaultValue="home"
                    aria-invalid={!!leadErrors.type} aria-describedby={leadErrors.type ? "lead-type-error" : undefined}
                    onBlur={(e) => fieldBlur(e, setLeadErrors)}
                    onChange={(e) => fieldChange(e, leadErrors, setLeadErrors)}>
                    <option value="home">{t("t1h")}</option>
                    <option value="building">{t("t2h")}</option>
                    <option value="fixer">{t("t3h")}</option>
                    <option value="mixed">{t("t4h")}</option>
                  </select>
                  {fieldError("lead-type-error", leadErrors, "type")}
                </label>
                <label>
                  <span>{t("f_city")}{reqMark}</span>
                  <input name="city" required aria-required="true" placeholder={t("ph_city")}
                    aria-invalid={!!leadErrors.city} aria-describedby={leadErrors.city ? "lead-city-error" : undefined}
                    onBlur={(e) => fieldBlur(e, setLeadErrors)}
                    onChange={(e) => fieldChange(e, leadErrors, setLeadErrors)} />
                  {fieldError("lead-city-error", leadErrors, "city")}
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
                  />
                </label>
                <label>
                  <span>{t("f_tenants")}</span>
                  <input
                    name="tenants"
                    placeholder={t("ph_tenants")}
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
              <div className="form-actions">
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
              <p className="fine form-no-docs">{t("form_no_docs")}</p>
              </div>
              {leadState === "success" && (
                <p className="success" role="status">{t("success_lead")}</p>
              )}
            </form>
            </div>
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
                <a href="#callback">{t("nav_calc")}</a>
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
                <span className="foot-disclaimer">{t("foot_disclaimer")}</span>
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
