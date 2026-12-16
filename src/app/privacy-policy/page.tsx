import type { Metadata } from "next";
import { LegalPage, type LegalSection } from "@/components/LegalPage";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How World Treasures collects, uses and protects personal information in line with South Africa's POPIA.",
  alternates: { canonical: "/privacy-policy" },
};

const sections: LegalSection[] = [
  { heading: "Who is responsible for your information", paragraphs: [
    "The business is operated by AL NASEEH TRADERS (PTY) LTD, trading as World Treasures, a South African private company (CIPC registration number 2025/103900/07). Its registered office and company-records address is Torquay St, Summerstrand, Port Elizabeth, Eastern Cape, 6001, South Africa. The retail premises are at 60-A Heugh Road, Walmer, Gqeberha (Port Elizabeth), Eastern Cape, South Africa. For privacy questions or requests, email info@worldtreasures.co.za.",
    "World Treasures acts as the responsible party under the Protection of Personal Information Act 4 of 2013 (POPIA) for personal information for which it determines the purpose and means of processing. This policy should be read together with any privacy information shown at the point where information is collected."
  ]},
  { heading: "Personal information we may collect", paragraphs: [
    "Depending on how you use the website and our services, we may collect information such as:"
  ], bullets: [
    "Contact details, including your name, email address and telephone number.",
    "Delivery and collection details, including delivery address and instructions.",
    "Account information and authentication-related records if you create or use a customer account.",
    "Order details, products purchased, transaction references, payment status and customer-service correspondence.",
    "Technical information needed to operate and secure the website, such as device, browser, log and cookie information."
  ]},
  { heading: "How we use personal information", paragraphs: [
    "We use personal information where reasonably necessary to respond to enquiries, create and administer accounts, process and fulfil orders, arrange delivery or collection, communicate about an order, provide customer support, maintain business records, prevent fraud, secure the website, and comply with legal obligations.",
    "We may also use information for marketing where permitted by law. Where consent is required, we will ask for it and provide a way to opt out. You can ask us to stop sending direct marketing at any time."
  ]},
  { heading: "Lawful grounds for processing", paragraphs: [
    "POPIA permits processing only where a lawful justification applies. Depending on the activity, this may include your consent, taking steps to enter into or perform a contract with you, compliance with a legal obligation, or another lawful justification recognised by POPIA. Where processing is based on consent, you may withdraw that consent, subject to legal and contractual limits."
  ]},
  { heading: "Cookies and website technologies", paragraphs: [
    "The website may use essential cookies or similar technologies to support core functions, remember preferences, maintain security and improve reliability. Your browser may allow you to control or delete cookies, although disabling essential cookies can affect website functionality. Any non-essential analytics or advertising technologies, if introduced, should be disclosed and managed in accordance with applicable law."
  ]},
  { heading: "When information may be shared", paragraphs: [
    "We do not sell personal information. We may share relevant information with service providers who help us operate the website and business, such as website hosting, database, email, payment-processing, fraud-prevention and delivery providers. They may use the information only as needed to provide their services and should be subject to appropriate confidentiality and security obligations.",
    "We may also disclose information where required by law, to respond to lawful requests, to protect customers or the business, or in connection with a business reorganisation, provided applicable privacy requirements are met."
  ]},
  { heading: "Processing outside South Africa", paragraphs: [
    "Some technology or service providers may store or process information in countries outside South Africa. Where personal information is transferred across borders, World Treasures must ensure that the transfer meets the requirements of POPIA, including applicable safeguards for the protection of the information."
  ]},
  { heading: "Security and retention", paragraphs: [
    "We take reasonable and appropriate technical and organisational steps to protect personal information against loss, unauthorised access, misuse, alteration or disclosure. No online system can be guaranteed to be completely secure.",
    "We keep personal information only for as long as reasonably necessary for the purpose for which it was collected, to provide services, resolve disputes, maintain required business records, meet legal obligations and enforce agreements. The period depends on the type of information and the applicable legal requirements."
  ]},
  { heading: "Your rights under POPIA", paragraphs: [
    "Subject to the conditions and limitations in POPIA and other applicable law, you may ask us to confirm whether we hold your personal information, request access to it, ask for inaccurate or incomplete information to be corrected, request deletion where legally appropriate, object to certain processing, and withdraw consent where processing is based on consent.",
    "To make a request, email info@worldtreasures.co.za with enough detail for us to identify the information and verify your identity. We may need to ask for reasonable proof of identity before acting on a request."
  ]},
  { heading: "Children's information", paragraphs: [
    "Our website is intended for general retail customers and is not designed to knowingly collect personal information from children without the consent of a competent person where POPIA requires it. If you believe a child has provided personal information improperly, contact us so that we can investigate."
  ]},
  { heading: "Personal information security compromises", paragraphs: [
    "If a security compromise involving personal information occurs, we will assess and handle it in accordance with POPIA, including notifying the Information Regulator and affected data subjects where required by law."
  ]},
  { heading: "Complaints and the Information Regulator", paragraphs: [
    "Please contact us first if you have a privacy concern so that we can try to resolve it. You may also lodge a complaint with the Information Regulator of South Africa. Current contact information is available at inforegulator.org.za; the Regulator lists enquiries@inforegulator.org.za and 010 023 5200."
  ]},
  { heading: "Changes to this policy", paragraphs: [
    "We may update this policy when our services, information practices or legal obligations change. The latest version and update date will appear on this page."
  ]}
];

export default function PrivacyPolicyPage() {
  return <LegalPage title="Privacy Policy" updated="16 December 2026" intro="We respect your privacy. This policy explains how World Treasures handles personal information in connection with our website and retail services, in accordance with South Africa's POPIA." sections={sections} />;
}
