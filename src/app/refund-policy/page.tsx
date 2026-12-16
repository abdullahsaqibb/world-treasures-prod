import type { Metadata } from "next";
import { LegalPage, type LegalSection } from "@/components/LegalPage";

export const metadata: Metadata = {
  title: "Refunds & Returns Policy",
  description: "World Treasures returns, refunds and cancellation information for South African customers.",
  alternates: { canonical: "/refund-policy" },
};

const sections: LegalSection[] = [
  { heading: "Our approach", paragraphs: [
    "We want you to receive the products you ordered in the condition reasonably expected. If an item is damaged, incorrect, missing, unsafe, defective or otherwise does not comply with the agreement or applicable law, contact us so that we can investigate and provide the remedy required.",
    "This policy does not limit any rights you have under the Consumer Protection Act 68 of 2008 (CPA), the Electronic Communications and Transactions Act 25 of 2002 (ECTA), or any other applicable law."
  ]},
  { heading: "Damaged, incorrect or missing items", paragraphs: [
    "Please contact us as soon as reasonably possible after delivery or collection. Email info@worldtreasures.co.za with your order number, a description of the issue and, where practical, clear photographs of the item, packaging and delivery condition.",
    "We will review the issue and explain the next steps. Depending on the circumstances and your legal rights, the appropriate remedy may include supplying the missing or correct item, replacement, repair where appropriate, or a refund. We will not require photographs or an original package where doing so would unlawfully restrict a statutory right."
  ]},
  { heading: "Defective, unsafe or non-compliant products", paragraphs: [
    "Under section 56 of the CPA, qualifying goods are subject to an implied warranty of quality. Within six months after delivery, if goods fail to meet the standards in section 55, a consumer may return them without penalty and at the supplier's risk and expense. At the consumer's direction, the supplier must repair or replace the goods, or refund the price paid, as provided by the Act.",
    "If a food or beverage product appears unsafe, contaminated, tampered with, incorrectly labelled in a material way, or past its applicable use-by date when supplied, do not consume it. Keep the product and packaging where safe to do so, and contact us promptly. We will assess the matter and apply the remedy required by law."
  ]},
  { heading: "Food, beverages and change-of-mind requests", paragraphs: [
    "Because we sell food and beverages, we may not be able to accept a change-of-mind return of opened, unsealed, perishable or temperature-sensitive products where the item can no longer safely be resold. This does not affect your rights if a product is defective, unsafe, incorrect or otherwise covered by consumer-protection law.",
    "For unopened, non-perishable items that are not defective, a change-of-mind return is not automatically guaranteed. Contact us before returning anything. Any goodwill return will be considered case by case, taking account of the product's condition, packaging, resale safety and applicable law. Please do not send items back without first contacting us."
  ]},
  { heading: "Cooling-off rights for online purchases", paragraphs: [
    "ECTA section 44 provides a seven-day cooling-off right for certain electronic transactions involving goods, subject to statutory exclusions. Importantly, the cooling-off right does not apply to every online purchase. Exclusions include certain foodstuffs and beverages intended for everyday consumption supplied to a consumer's home, residence or workplace, as well as other categories specified by the Act.",
    "If you believe your purchase qualifies, contact us within the applicable period and identify the order. Where section 44 applies, the only charge permitted is the direct cost of returning the goods, and any refund due after payment must be made within 30 days of cancellation. Other statutory rights remain unaffected."
  ]},
  { heading: "Order cancellations", paragraphs: [
    "If you need to cancel an order, contact us as soon as possible at info@worldtreasures.co.za and include your order number. We will try to stop an order that has not yet been dispatched or prepared for collection, but cannot guarantee cancellation once fulfilment has progressed.",
    "If we cannot supply an item you have paid for, we will notify you and arrange the refund or other remedy required by law. ECTA section 46(3) requires a supplier who is unable to perform because ordered goods are unavailable to notify the consumer immediately and refund payments within 30 days after that notification."
  ]},
  { heading: "How refunds are handled", paragraphs: [
    "Where a refund is due, we will confirm the amount and the method of repayment. Where reasonably possible, refunds will be made to the original payment method. The time for the funds to appear may depend on the bank or payment provider, but this does not extend any statutory refund deadline.",
    "If we need information to verify the order or process a refund, we will request it securely. Never send your full card number, PIN, CVV or banking password by email or message."
  ]},
  { heading: "Return arrangements and costs", paragraphs: [
    "Please contact us before arranging a return so that we can confirm the appropriate method and destination. For returns required under the CPA because goods qualify under section 56, the return is at the supplier's risk and expense as provided by the Act. For an eligible ECTA section 44 cancellation, the consumer may be charged only the direct cost of returning the goods.",
    "For any voluntary goodwill return outside statutory rights, we will confirm any applicable return arrangements and costs before you send the item."
  ]},
  { heading: "Contact us", paragraphs: [
    "The retailer is AL NASEEH TRADERS (PTY) LTD, trading as World Treasures (CIPC registration number 2025/103900/07). For all return, refund or cancellation requests, email info@worldtreasures.co.za. Include your order number, the affected product and a short explanation. Our retail premises are at 60-A Heugh Road, Walmer, Gqeberha (Port Elizabeth), Eastern Cape, South Africa. The company's registered office is Torquay St, Summerstrand, Port Elizabeth, Eastern Cape, 6001, South Africa."
  ]}
];

export default function RefundPolicyPage() {
  return <LegalPage title="Refunds & Returns Policy" updated="16 December 2026" intro="This policy explains how to contact World Treasures about returns, refunds and cancellations. Your statutory consumer rights always take priority over any wording in this policy." sections={sections} />;
}
