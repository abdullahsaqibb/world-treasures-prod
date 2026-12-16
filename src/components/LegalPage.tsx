"use client";
import type { ReactNode } from "react";

export type LegalSection = {
  heading: string;
  paragraphs?: string[];
  bullets?: string[];
};

export function LegalPage({title, updated, intro, sections}: {
  title: string;
  updated: string;
  intro: string;
  sections: LegalSection[];
}) {
  return (
    <main className="wt-legal-page">
      <style>{`
        .wt-legal-page{min-height:70vh;background:var(--bg,#f6f3eb);color:var(--ink,#15243b);padding:clamp(38px,7vw,88px) 20px 80px;font-family:inherit}
        .wt-legal-shell{width:min(900px,100%);margin:0 auto}
        .wt-legal-back{display:inline-flex;align-items:center;gap:8px;color:var(--ink,#15243b);font-weight:700;text-decoration:none;margin-bottom:30px}
        .wt-legal-back:hover{text-decoration:underline}
        .wt-legal-kicker{font-size:12px;letter-spacing:.16em;text-transform:uppercase;color:#96712e;font-weight:800;margin:0 0 12px}
        .wt-legal-title{font-size:clamp(34px,6vw,58px);line-height:1.04;letter-spacing:-.04em;margin:0 0 14px;font-weight:800}
        .wt-legal-updated{font-size:13px;opacity:.7;margin:0 0 28px}
        .wt-legal-intro{font-size:17px;line-height:1.75;padding:22px 24px;border-left:4px solid #d7ad55;background:rgba(255,255,255,.55);border-radius:0 12px 12px 0;margin:0 0 34px}
        .wt-legal-section{padding:0 0 24px;margin:0 0 24px;border-bottom:1px solid rgba(21,36,59,.13)}
        .wt-legal-section h2{font-size:21px;line-height:1.3;margin:0 0 12px;font-weight:800}
        .wt-legal-section p,.wt-legal-section li{font-size:15px;line-height:1.8;margin:0 0 10px}
        .wt-legal-section ul{padding-left:22px;margin:8px 0}
        .wt-legal-contact{margin-top:30px;padding:22px 24px;border-radius:14px;background:#15243b;color:#fff}
        .wt-legal-contact a{color:#f1c66d}
        .wt-legal-footer{display:flex;gap:18px;flex-wrap:wrap;margin-top:28px;font-size:14px}
        .wt-legal-footer a{color:inherit;font-weight:700}
        @media(max-width:600px){.wt-legal-page{padding-left:16px;padding-right:16px}.wt-legal-intro{padding:18px;font-size:16px}.wt-legal-section h2{font-size:19px}}
      `}</style>
      <div className="wt-legal-shell">
        <a className="wt-legal-back" href="/">← Back to World Treasures</a>
        <p className="wt-legal-kicker">World Treasures · Customer information</p>
        <h1 className="wt-legal-title">{title}</h1>
        <p className="wt-legal-updated">Last updated: {updated}</p>
        <p className="wt-legal-intro">{intro}</p>
        {sections.map((section, index) => (
          <section className="wt-legal-section" key={section.heading}>
            <h2>{index + 1}. {section.heading}</h2>
            {section.paragraphs?.map((paragraph, i) => <p key={i}>{paragraph}</p>)}
            {section.bullets && <ul>{section.bullets.map((bullet, i) => <li key={i}>{bullet}</li>)}</ul>}
          </section>
        ))}
        <div className="wt-legal-contact">
          <strong>Questions about this policy?</strong>
          <p>Contact World Treasures at <a href="mailto:info@worldtreasures.co.za">info@worldtreasures.co.za</a> or write to us at 60-A Heugh Road, Walmer, Gqeberha (Port Elizabeth), Eastern Cape, South Africa.</p>
        </div>
        <nav className="wt-legal-footer" aria-label="Other policies">
          <a href="/terms-and-conditions">Terms &amp; Conditions</a>
          <a href="/privacy-policy">Privacy Policy</a>
          <a href="/refund-policy">Refunds &amp; Returns</a>
        </nav>
      </div>
    </main>
  );
}
