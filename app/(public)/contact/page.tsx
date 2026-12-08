import type { Metadata } from "next";
import EnquiryForm from "../enquiry/EnquiryForm";

export const metadata: Metadata = {
  title: "Contact CookOnStay for Food & Catering | Madurai",
  description:
    "Contact CookOnStay in Madurai for catering services, bulk idly orders, mini tiffin for functions, workplace food and general enquiries.",
  alternates: {
    canonical: "/contact",
  },
};

export default function ContactPage() {
  return <EnquiryForm />;
}
