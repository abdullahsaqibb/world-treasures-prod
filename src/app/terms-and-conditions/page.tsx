import type { Metadata } from "next";
import { LegalPage, type LegalSection } from "@/components/LegalPage";

export const metadata: Metadata = {
  title: "Terms & Conditions",
  description: "Terms governing use of the World Treasures website and online shopping in South Africa.",
  alternates: { canonical: "/terms-and-conditions" },
};

const sections: LegalSection[] = [
  { heading: "About World Treasures and this website", paragraphs: [
    "The website and retail business are operated by AL NASEEH TRADERS (PTY) LTD, trading as World Treasures, a South African private company (CIPC registration number 2025/103900/07). The company's registered office and company-records address is Torquay St, Summerstrand, Port Elizabeth, Eastern Cape, 6001, South Africa. The retail premises address is 60-A Heugh Road, Walmer, Gqeberha (Port Elizabeth), Eastern Cape, South Africa. You can contact us at info@worldtreasures.co.za.",
    "The website may display products and catalogue information before online ordering is enabled. Where checkout or ordering is not available, browsing the catalogue does not create a purchase contract. These terms apply to website use and, once online ordering is enabled, to orders placed through the website."
  ]},
  { heading: "Using the website", paragraphs: [
    "You agree to use the website lawfully and not to interfere with its operation, attempt unauthorised access, introduce malicious code, or use it in a way that infringes another person's rights.",
    "You are responsible for ensuring that contact, account and delivery information you provide is accurate and kept up to date. If you create an account, keep your login credentials confidential and notify us if you suspect unauthorised access."
  ]},
  { heading: "Product information and availability", paragraphs: [
    "We take reasonable care to describe products accurately. Product photographs are illustrative and packaging, labels, ingredients, sizes or product presentation may vary between markets and batches. The actual product packaging and label supplied with the item should be used to confirm ingredients, allergens, storage instructions and other safety information.",
    "Product availability may change. We will let you know if an item you ordered is unavailable and explain the available options, including a refund where required by law."
  ]},
  { heading: "Prices and payment", paragraphs: [
    "Prices will be displayed in South African rand (ZAR) unless stated otherwise. Any delivery charge, tax or other mandatory cost applicable to an order will be shown before you submit the order.",
    "When online checkout is available, payment methods will be shown at checkout. An order is not paid merely because it has been added to a cart. Do not send full card details, PINs or passwords to us by email or message. Payment processing may be provided by a third-party payment service provider."
  ]},
  { heading: "Orders and contract formation", paragraphs: [
    "When online ordering is enabled, submitting an order is an offer to purchase the listed products. We will send an acknowledgement of receipt; acceptance and fulfilment are subject to product availability, successful payment where required, and confirmation by World Treasures.",
    "Before placing an order, you should be able to review the items, quantities, delivery details and total price and correct mistakes. Keep your order confirmation and related correspondence as your transaction record."
  ]},
  { heading: "Delivery and collection", paragraphs: [
    "Available delivery and collection methods, service areas, fees and estimated timeframes will be displayed before an order is placed. These details may vary by destination, order size and operational conditions. We will not treat an estimate as a guaranteed delivery time unless we expressly confirm it as such.",
    "Please provide a complete delivery address and a contact number for delivery coordination. If an order is delayed or cannot be delivered, contact us at info@worldtreasures.co.za so that we can investigate and agree the next steps. Your statutory rights remain unaffected."
  ]},
  { heading: "Cancellations, returns and consumer rights", paragraphs: [
    "You may contact us promptly to request cancellation before an order is dispatched. We will confirm whether the order can still be stopped and explain any refund due.",
    "Nothing in these terms limits rights available under the Consumer Protection Act 68 of 2008 (CPA), the Electronic Communications and Transactions Act 25 of 2002 (ECTA), or any other applicable law. Qualifying defective, unsafe or non-compliant goods may be returned under the CPA, including the applicable implied warranty of quality. The separate Refunds & Returns Policy explains how to contact us.",
    "ECTA's seven-day cooling-off right does not apply to every online purchase. The Act contains exclusions, including certain foodstuffs and beverages intended for everyday consumption supplied to a consumer's home, residence or workplace. Whether a particular transaction qualifies depends on the law and the facts."
  ]},
  { heading: "Food, beverages and allergens", paragraphs: [
    "Please check the actual packaging for ingredients, allergen declarations, nutritional information, storage instructions, best-before or use-by dates, and country-specific labelling. If you have an allergy or dietary restriction, contact us for clarification before consuming a product. Do not consume a product if its seal, packaging or condition gives you reason to believe it may be unsafe; contact us instead."
  ]},
  { heading: "Website content and intellectual property", paragraphs: [
    "Unless otherwise indicated, website text, branding, layout and original materials are owned by or used with permission by their respective rights holders. You may view and use the website for personal, non-commercial shopping purposes. You may not reproduce or commercially exploit website materials without permission, except where the law allows."
  ]},
  { heading: "Liability", paragraphs: [
    "We do not exclude or limit liability where doing so would be unlawful. Subject to non-excludable consumer rights, we are not responsible for loss caused by your misuse of the website, inaccurate information supplied by you, or events outside our reasonable control. Nothing in this section removes a remedy available to you under applicable law."
  ]},
  { heading: "Complaints and contact", paragraphs: [
    "If you have a question, complaint or concern about an order, please email info@worldtreasures.co.za and include your order number, if available. We will review the matter and respond using the contact details you provide."
  ]},
  { heading: "Applicable law and changes", paragraphs: [
    "These terms are governed by the laws of the Republic of South Africa. Any dispute will be dealt with by a forum with jurisdiction, subject to applicable consumer protections.",
    "We may update these terms to reflect changes to the website, business operations or law. The latest version and its update date will be published on this page. Changes do not retrospectively remove rights already accrued under law."
  ]}
];

export default function TermsAndConditionsPage() {
  return <LegalPage title="Terms & Conditions" updated="16 December 2026" intro="Please read these terms before using the World Treasures website. They explain the rules for browsing the site and, when enabled, placing an online order." sections={sections} />;
}
