"use client";

import Container from "@/components/shared/Container";
import { getErrorMessage } from "@/lib/errors";
import Link from "next/link";
import {
  getAnswerStatus,
  getLifestyleReportLines,
  getScoreBand,
  getWelcomeMessage,
  getWelcomeTitle,
  type ReportLanguage,
  type ScaleStatus,
} from "@/lib/lifestyle-report";
import { LIFESTYLE_QUESTIONS } from "@/lib/lifestyle-questions";
import { Languages } from "lucide-react";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";

const WHATSAPP_NUMBER = "919013103676";
const LANGUAGE_STORAGE_KEY = "sutra-assessment-language";

type Language = ReportLanguage;

function getStoredLanguage(): Language {
  if (typeof window === "undefined") return "en";
  const saved = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
  return saved === "hi" || saved === "en" ? saved : "en";
}

function getServerLanguage(): Language {
  return "en";
}

function subscribeToLanguage(onStoreChange: () => void) {
  window.addEventListener("storage", onStoreChange);
  return () => window.removeEventListener("storage", onStoreChange);
}

function setStoredLanguage(language: Language) {
  window.localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
  window.dispatchEvent(new Event("storage"));
}

/* Manual Hindi translations â€” no external translation service is used. */
const HI: Record<string, string> = {
  "Health screening & lifestyle assessment": "à¤¸à¥à¤µà¤¾à¤¸à¥à¤¥à¥à¤¯ à¤œà¤¾à¤à¤š à¤”à¤° à¤œà¥€à¤µà¤¨à¤¶à¥ˆà¤²à¥€ à¤®à¥‚à¤²à¥à¤¯à¤¾à¤‚à¤•à¤¨",
  "Your Health Report, made simple": "à¤†à¤ªà¤•à¥€ à¤¸à¥à¤µà¤¾à¤¸à¥à¤¥à¥à¤¯ à¤°à¤¿à¤ªà¥‹à¤°à¥à¤Ÿ, à¤…à¤¬ à¤†à¤¸à¤¾à¤¨",
  "Fill in your details, answer 21 quick lifestyle questions, and get a complete health report you can save and share on WhatsApp.": "à¤…à¤ªà¤¨à¤¾ à¤µà¤¿à¤µà¤°à¤£ à¤­à¤°à¥‡à¤‚, 21 à¤œà¥€à¤µà¤¨à¤¶à¥ˆà¤²à¥€ à¤•à¥‡ à¤ªà¥à¤°à¤¶à¥à¤¨à¥‹à¤‚ à¤•à¥‡ à¤‰à¤¤à¥à¤¤à¤° à¤¦à¥‡à¤‚, à¤”à¤° à¤à¤• à¤ªà¥‚à¤°à¥à¤£ à¤¸à¥à¤µà¤¾à¤¸à¥à¤¥à¥à¤¯ à¤°à¤¿à¤ªà¥‹à¤°à¥à¤Ÿ à¤ªà¤¾à¤à¤ à¤œà¤¿à¤¸à¥‡ à¤†à¤ª à¤¸à¤¹à¥‡à¤œà¤•à¤° WhatsApp à¤ªà¤° à¤¸à¤¾à¤à¤¾ à¤•à¤° à¤¸à¤•à¤¤à¥‡ à¤¹à¥ˆà¤‚à¥¤",
  Start: "à¤¶à¥à¤°à¥‚ à¤•à¤°à¥‡à¤‚",
  "Personal details": "à¤µà¥à¤¯à¤•à¥à¤¤à¤¿à¤—à¤¤ à¤µà¤¿à¤µà¤°à¤£",
  "Health measurements": "à¤¸à¥à¤µà¤¾à¤¸à¥à¤¥à¥à¤¯ à¤®à¤¾à¤ª",
  "Lifestyle assessment": "à¤œà¥€à¤µà¤¨à¤¶à¥ˆà¤²à¥€ à¤®à¥‚à¤²à¥à¤¯à¤¾à¤‚à¤•à¤¨",
  "Review & save": "à¤¸à¤®à¥€à¤•à¥à¤·à¤¾ à¤”à¤° à¤¸à¤¹à¥‡à¤œà¥‡à¤‚",
  "Step {n}": "à¤šà¤°à¤£ {n}",
  "Step {n} of 4": "à¤šà¤°à¤£ {n} / 4",
  "We use this to create your Patient ID and health report. Your details are kept private.": "à¤¹à¤® à¤‡à¤¸à¤•à¤¾ à¤‰à¤ªà¤¯à¥‹à¤— à¤†à¤ªà¤•à¤¾ à¤°à¥‹à¤—à¥€ à¤†à¤ˆà¤¡à¥€ à¤”à¤° à¤¸à¥à¤µà¤¾à¤¸à¥à¤¥à¥à¤¯ à¤°à¤¿à¤ªà¥‹à¤°à¥à¤Ÿ à¤¬à¤¨à¤¾à¤¨à¥‡ à¤•à¥‡ à¤²à¤¿à¤ à¤•à¤°à¤¤à¥‡ à¤¹à¥ˆà¤‚à¥¤ à¤†à¤ªà¤•à¤¾ à¤µà¤¿à¤µà¤°à¤£ à¤¨à¤¿à¤œà¥€ à¤°à¤–à¤¾ à¤œà¤¾à¤¤à¤¾ à¤¹à¥ˆà¥¤",
  "Name *": "à¤¨à¤¾à¤® *",
  "Your name": "à¤†à¤ªà¤•à¤¾ à¤¨à¤¾à¤®",
  "Mobile number *": "à¤®à¥‹à¤¬à¤¾à¤‡à¤² à¤¨à¤‚à¤¬à¤° *",
  "e.g. 9876543210": "à¤‰à¤¦à¤¾. 9876543210",
  "Age *": "à¤†à¤¯à¥ *",
  Years: "à¤µà¤°à¥à¤·",
  "Gender *": "à¤²à¤¿à¤‚à¤— *",
  "Select gender": "à¤²à¤¿à¤‚à¤— à¤šà¥à¤¨à¥‡à¤‚",
  Female: "à¤®à¤¹à¤¿à¤²à¤¾",
  Male: "à¤ªà¥à¤°à¥à¤·",
  Other: "à¤…à¤¨à¥à¤¯",
  "Prefer not to say": "à¤¬à¤¤à¤¾à¤¨à¤¾ à¤¨à¤¹à¥€à¤‚ à¤šà¤¾à¤¹à¥‡à¤‚",
  "Enter what you know. All fields here are optional, but more details make a better report. BMI is calculated automatically.": "à¤œà¥‹ à¤†à¤ª à¤œà¤¾à¤¨à¤¤à¥‡ à¤¹à¥ˆà¤‚ à¤¦à¤°à¥à¤œ à¤•à¤°à¥‡à¤‚à¥¤ à¤¯à¤¹à¤¾à¤ à¤¸à¤­à¥€ à¤«à¤¼à¥€à¤²à¥à¤¡ à¤µà¥ˆà¤•à¤²à¥à¤ªà¤¿à¤• à¤¹à¥ˆà¤‚, à¤²à¥‡à¤•à¤¿à¤¨ à¤…à¤§à¤¿à¤• à¤µà¤¿à¤µà¤°à¤£ à¤¬à¥‡à¤¹à¤¤à¤° à¤°à¤¿à¤ªà¥‹à¤°à¥à¤Ÿ à¤¬à¤¨à¤¾à¤¤à¤¾ à¤¹à¥ˆà¥¤ BMI à¤¸à¥à¤µà¤¤à¤ƒ à¤—à¤£à¤¨à¤¾ à¤•à¤¿à¤¯à¤¾ à¤œà¤¾à¤¤à¤¾ à¤¹à¥ˆà¥¤",
  "Systolic BP (mmHg)": "à¤¸à¤¿à¤¸à¥à¤Ÿà¥‹à¤²à¤¿à¤• BP (mmHg)",
  "e.g. 120": "à¤‰à¤¦à¤¾. 120",
  "Diastolic BP (mmHg)": "à¤¡à¤¾à¤¯à¤¸à¥à¤Ÿà¥‹à¤²à¤¿à¤• BP (mmHg)",
  "e.g. 80": "à¤‰à¤¦à¤¾. 80",
  "Heart rate (BPM)": "à¤¹à¥ƒà¤¦à¤¯ à¤—à¤¤à¤¿ (BPM)",
  "e.g. 72": "à¤‰à¤¦à¤¾. 72",
  "Weight (kg)": "à¤µà¤œà¤¼à¤¨ (à¤•à¤¿à¤—à¥à¤°à¤¾)",
  "e.g. 65": "à¤‰à¤¦à¤¾. 65",
  "Height (cm)": "à¤Šà¤à¤šà¤¾à¤ˆ (à¤¸à¥‡à¤®à¥€)",
  "e.g. 170": "à¤‰à¤¦à¤¾. 170",
  "BMI (auto-calculated)": "BMI (à¤¸à¥à¤µà¤¤à¤ƒ à¤—à¤£à¤¨à¤¾)",
  "BP: {category}": "BP: {category}",
  "Pulse: {category}": "à¤¨à¤¾à¤¡à¤¼à¥€: {category}",
  "BMI: {category}": "BMI: {category}",
  "Lifestyle assessment (21 questions)": "à¤œà¥€à¤µà¤¨à¤¶à¥ˆà¤²à¥€ à¤®à¥‚à¤²à¥à¤¯à¤¾à¤‚à¤•à¤¨ (21 à¤ªà¥à¤°à¤¶à¥à¤¨)",
  "Choose Yes or No based on your usual routine. Your score updates automatically.": "à¤…à¤ªà¤¨à¥€ à¤¸à¤¾à¤®à¤¾à¤¨à¥à¤¯ à¤¦à¤¿à¤¨à¤šà¤°à¥à¤¯à¤¾ à¤•à¥‡ à¤†à¤§à¤¾à¤° à¤ªà¤° à¤¹à¤¾à¤ à¤¯à¤¾ à¤¨à¤¹à¥€à¤‚ à¤šà¥à¤¨à¥‡à¤‚à¥¤ à¤†à¤ªà¤•à¤¾ à¤¸à¥à¤•à¥‹à¤° à¤¸à¥à¤µà¤¤à¤ƒ à¤…à¤ªà¤¡à¥‡à¤Ÿ à¤¹à¥‹à¤¤à¤¾ à¤¹à¥ˆà¥¤",
  "Current lifestyle score": "à¤µà¤°à¥à¤¤à¤®à¤¾à¤¨ à¤œà¥€à¤µà¤¨à¤¶à¥ˆà¤²à¥€ à¤¸à¥à¤•à¥‹à¤°",
  "Overall lifestyle score": "à¤•à¥à¤² à¤œà¥€à¤µà¤¨à¤¶à¥ˆà¤²à¥€ à¤¸à¥à¤•à¥‹à¤°",
  "Good habit": "à¤…à¤šà¥à¤›à¥€ à¤†à¤¦à¤¤",
  "Moderate risk": "à¤®à¤§à¥à¤¯à¤® à¤œà¥‹à¤–à¤¿à¤®",
  "High priority": "à¤ªà¥à¤°à¤¾à¤¥à¤®à¤¿à¤•à¤¤à¤¾ à¤µà¤¾à¤²à¤¾",
  "Strong lifestyle habits": "à¤®à¤œà¤¼à¤¬à¥‚à¤¤ à¤œà¥€à¤µà¤¨à¤¶à¥ˆà¤²à¥€ à¤†à¤¦à¤¤à¥‡à¤‚",
  "Building better habits": "à¤¬à¥‡à¤¹à¤¤à¤° à¤†à¤¦à¤¤à¥‡à¤‚ à¤¬à¤¨à¤¾à¤¤à¥‡ à¤¹à¥à¤",
  "Needs attention": "à¤§à¥à¤¯à¤¾à¤¨ à¤¦à¥‡à¤¨à¥‡ à¤•à¥€ à¤†à¤µà¤¶à¥à¤¯à¤•à¤¤à¤¾",
  "Welcome to a healthier you!": "à¤à¤• à¤¸à¥à¤µà¤¸à¥à¤¥ à¤†à¤ª à¤•à¥€ à¤“à¤° à¤¸à¥à¤µà¤¾à¤—à¤¤ à¤¹à¥ˆ!",
  "Small, steady steps make the biggest difference. We are glad you took this first step â€” keep going, and our team is here to support you whenever you are ready.": "à¤›à¥‹à¤Ÿà¥‡, à¤¨à¤¿à¤°à¤‚à¤¤à¤° à¤•à¤¦à¤® à¤¸à¤¬à¤¸à¥‡ à¤¬à¤¡à¤¼à¤¾ à¤…à¤‚à¤¤à¤° à¤²à¤¾à¤¤à¥‡ à¤¹à¥ˆà¤‚à¥¤ à¤¹à¤®à¥‡à¤‚ à¤–à¥à¤¶à¥€ à¤¹à¥ˆ à¤•à¤¿ à¤†à¤ªà¤¨à¥‡ à¤¯à¤¹ à¤ªà¤¹à¤²à¤¾ à¤•à¤¦à¤® à¤‰à¤ à¤¾à¤¯à¤¾ â€” à¤†à¤—à¥‡ à¤¬à¤¢à¤¼à¤¤à¥‡ à¤°à¤¹à¥‡à¤‚, à¤”à¤° à¤œà¤¬ à¤­à¥€ à¤†à¤ª à¤¤à¥ˆà¤¯à¤¾à¤° à¤¹à¥‹à¤‚ à¤¹à¤®à¤¾à¤°à¥€ à¤Ÿà¥€à¤® à¤†à¤ªà¤•à¥‡ à¤¸à¤¾à¤¥ à¤¹à¥ˆà¥¤",
  "Book a consultation": "à¤ªà¤°à¤¾à¤®à¤°à¥à¤¶ à¤¬à¥à¤• à¤•à¤°à¥‡à¤‚",
  "Question {n}": "à¤ªà¥à¤°à¤¶à¥à¤¨ {n}",
  Yes: "à¤¹à¤¾à¤",
  No: "à¤¨à¤¹à¥€à¤‚",
  "Review & save your report": "à¤…à¤ªà¤¨à¥€ à¤°à¤¿à¤ªà¥‹à¤°à¥à¤Ÿ à¤•à¥€ à¤¸à¤®à¥€à¤•à¥à¤·à¤¾ à¤•à¤°à¥‡à¤‚ à¤”à¤° à¤¸à¤¹à¥‡à¤œà¥‡à¤‚",
  "Check your details. When you save, a Patient ID and a text health report will be generated.": "à¤…à¤ªà¤¨à¤¾ à¤µà¤¿à¤µà¤°à¤£ à¤œà¤¾à¤à¤šà¥‡à¤‚à¥¤ à¤¸à¤¹à¥‡à¤œà¤¨à¥‡ à¤ªà¤° à¤°à¥‹à¤—à¥€ à¤†à¤ˆà¤¡à¥€ à¤”à¤° à¤Ÿà¥‡à¤•à¥à¤¸à¥à¤Ÿ à¤¸à¥à¤µà¤¾à¤¸à¥à¤¥à¥à¤¯ à¤°à¤¿à¤ªà¥‹à¤°à¥à¤Ÿ à¤¤à¥ˆà¤¯à¤¾à¤° à¤•à¥€ à¤œà¤¾à¤à¤—à¥€à¥¤",
  Name: "à¤¨à¤¾à¤®",
  Mobile: "à¤®à¥‹à¤¬à¤¾à¤‡à¤²",
  "Age / Gender": "à¤†à¤¯à¥ / à¤²à¤¿à¤‚à¤—",
  "Blood pressure": "à¤°à¤•à¥à¤¤à¤šà¤¾à¤ª",
  "Heart rate": "à¤¹à¥ƒà¤¦à¤¯ à¤—à¤¤à¤¿",
  "Weight / Height": "à¤µà¤œà¤¼à¤¨ / à¤Šà¤à¤šà¤¾à¤ˆ",
  BMI: "BMI",
  "Lifestyle score": "à¤œà¥€à¤µà¤¨à¤¶à¥ˆà¤²à¥€ à¤¸à¥à¤•à¥‹à¤°",
  "Consent (required)": "à¤¸à¤¹à¤®à¤¤à¤¿ (à¤†à¤µà¤¶à¥à¤¯à¤•)",
  "I confirm the information I provided is accurate to the best of my knowledge, and I consent to Sutra Health storing it for health screening and follow-up.": "à¤®à¥ˆà¤‚ à¤ªà¥à¤·à¥à¤Ÿà¤¿ à¤•à¤°à¤¤à¤¾/à¤•à¤°à¤¤à¥€ à¤¹à¥‚à¤ à¤•à¤¿ à¤®à¥‡à¤°à¥‡ à¤¦à¥à¤µà¤¾à¤°à¤¾ à¤¦à¥€ à¤—à¤ˆ à¤œà¤¾à¤¨à¤•à¤¾à¤°à¥€ à¤®à¥‡à¤°à¥€ à¤œà¤¾à¤¨à¤•à¤¾à¤°à¥€ à¤•à¥‡ à¤…à¤¨à¥à¤¸à¤¾à¤° à¤¸à¤¹à¥€ à¤¹à¥ˆ, à¤”à¤° à¤®à¥ˆà¤‚ à¤¸à¥à¤µà¤¾à¤¸à¥à¤¥à¥à¤¯ à¤œà¤¾à¤à¤š à¤¤à¤¥à¤¾ à¤«à¤¼à¥‰à¤²à¥‹-à¤…à¤ª à¤•à¥‡ à¤²à¤¿à¤ à¤‡à¤¸à¥‡ Sutra Health à¤¦à¥à¤µà¤¾à¤°à¤¾ à¤¸à¤‚à¤—à¥à¤°à¤¹à¥€à¤¤ à¤•à¤°à¤¨à¥‡ à¤•à¥€ à¤¸à¤¹à¤®à¤¤à¤¿ à¤¦à¥‡à¤¤à¤¾/à¤¦à¥‡à¤¤à¥€ à¤¹à¥‚à¤à¥¤",
  "This report is for health screening support. It is not a medical diagnosis.": "à¤¯à¤¹ à¤°à¤¿à¤ªà¥‹à¤°à¥à¤Ÿ à¤¸à¥à¤µà¤¾à¤¸à¥à¤¥à¥à¤¯ à¤œà¤¾à¤à¤š à¤•à¥‡ à¤²à¤¿à¤ à¤¸à¤¹à¤¾à¤¯à¤¤à¤¾ à¤¹à¥ˆà¥¤ à¤¯à¤¹ à¤šà¤¿à¤•à¤¿à¤¤à¥à¤¸à¤¾ à¤¨à¤¿à¤¦à¤¾à¤¨ à¤¨à¤¹à¥€à¤‚ à¤¹à¥ˆà¥¤",
  Back: "à¤µà¤¾à¤ªà¤¸",
  Continue: "à¤†à¤—à¥‡ à¤¬à¤¢à¤¼à¥‡à¤‚",
  "Saving report...": "à¤°à¤¿à¤ªà¥‹à¤°à¥à¤Ÿ à¤¸à¤¹à¥‡à¤œà¥€ à¤œà¤¾ à¤°à¤¹à¥€ à¤¹à¥ˆ...",
  "Save & generate report": "à¤¸à¤¹à¥‡à¤œà¥‡à¤‚ à¤”à¤° à¤°à¤¿à¤ªà¥‹à¤°à¥à¤Ÿ à¤¤à¥ˆà¤¯à¤¾à¤° à¤•à¤°à¥‡à¤‚",
  "Registration successful": "à¤ªà¤‚à¤œà¥€à¤•à¤°à¤£ à¤¸à¤«à¤²",
  "Your health report is ready": "à¤†à¤ªà¤•à¥€ à¤¸à¥à¤µà¤¾à¤¸à¥à¤¥à¥à¤¯ à¤°à¤¿à¤ªà¥‹à¤°à¥à¤Ÿ à¤¤à¥ˆà¤¯à¤¾à¤° à¤¹à¥ˆ",
  "Your details were saved securely. You can share the report on WhatsApp or copy it.": "à¤†à¤ªà¤•à¤¾ à¤µà¤¿à¤µà¤°à¤£ à¤¸à¥à¤°à¤•à¥à¤·à¤¿à¤¤ à¤°à¥‚à¤ª à¤¸à¥‡ à¤¸à¤¹à¥‡à¤œà¤¾ à¤—à¤¯à¤¾ à¤¹à¥ˆà¥¤ à¤†à¤ª à¤°à¤¿à¤ªà¥‹à¤°à¥à¤Ÿ WhatsApp à¤ªà¤° à¤¸à¤¾à¤à¤¾ à¤•à¤° à¤¸à¤•à¤¤à¥‡ à¤¹à¥ˆà¤‚ à¤¯à¤¾ à¤•à¥‰à¤ªà¥€ à¤•à¤° à¤¸à¤•à¤¤à¥‡ à¤¹à¥ˆà¤‚à¥¤",
  "Patient ID": "à¤°à¥‹à¤—à¥€ à¤†à¤ˆà¤¡à¥€",
  "Complete health report": "à¤ªà¥‚à¤°à¥à¤£ à¤¸à¥à¤µà¤¾à¤¸à¥à¤¥à¥à¤¯ à¤°à¤¿à¤ªà¥‹à¤°à¥à¤Ÿ",
  "Health report text": "à¤¸à¥à¤µà¤¾à¤¸à¥à¤¥à¥à¤¯ à¤°à¤¿à¤ªà¥‹à¤°à¥à¤Ÿ à¤Ÿà¥‡à¤•à¥à¤¸à¥à¤Ÿ",
  "Review the message before sending. WhatsApp will open the Sutra Health chat with this report pre-filled â€” you must press Send yourself.": "à¤­à¥‡à¤œà¤¨à¥‡ à¤¸à¥‡ à¤ªà¤¹à¤²à¥‡ à¤¸à¤‚à¤¦à¥‡à¤¶ à¤•à¥€ à¤¸à¤®à¥€à¤•à¥à¤·à¤¾ à¤•à¤°à¥‡à¤‚à¥¤ WhatsApp, Sutra Health à¤šà¥ˆà¤Ÿ à¤•à¥‹ à¤¯à¤¹ à¤°à¤¿à¤ªà¥‹à¤°à¥à¤Ÿ à¤ªà¤¹à¤²à¥‡ à¤¸à¥‡ à¤­à¤°à¥€ à¤¹à¥à¤ˆ à¤–à¥‹à¤²à¥‡à¤—à¤¾ â€” à¤†à¤ªà¤•à¥‹ à¤¸à¥à¤µà¤¯à¤‚ 'à¤­à¥‡à¤œà¥‡à¤‚' à¤¦à¤¬à¤¾à¤¨à¤¾ à¤¹à¥‹à¤—à¤¾à¥¤",
  "Share on WhatsApp": "WhatsApp à¤ªà¤° à¤¸à¤¾à¤à¤¾ à¤•à¤°à¥‡à¤‚",
  Copied: "à¤•à¥‰à¤ªà¥€ à¤¹à¥‹ à¤—à¤¯à¤¾",
  "Copy report": "à¤°à¤¿à¤ªà¥‹à¤°à¥à¤Ÿ à¤•à¥‰à¤ªà¥€ à¤•à¤°à¥‡à¤‚",
  "Edit details": "à¤µà¤¿à¤µà¤°à¤£ à¤¸à¤‚à¤ªà¤¾à¤¦à¤¿à¤¤ à¤•à¤°à¥‡à¤‚",
  Privacy: "à¤—à¥‹à¤ªà¤¨à¥€à¤¯à¤¤à¤¾",
  "No private report link is created. The report is shared only as text when you choose to send it.": "à¤•à¥‹à¤ˆ à¤¨à¤¿à¤œà¥€ à¤°à¤¿à¤ªà¥‹à¤°à¥à¤Ÿ à¤²à¤¿à¤‚à¤• à¤¨à¤¹à¥€à¤‚ à¤¬à¤¨à¤¾à¤¯à¤¾ à¤œà¤¾à¤¤à¤¾à¥¤ à¤°à¤¿à¤ªà¥‹à¤°à¥à¤Ÿ à¤•à¥‡à¤µà¤² à¤Ÿà¥‡à¤•à¥à¤¸à¥à¤Ÿ à¤•à¥‡ à¤°à¥‚à¤ª à¤®à¥‡à¤‚ à¤¸à¤¾à¤à¤¾ à¤•à¥€ à¤œà¤¾à¤¤à¥€ à¤¹à¥ˆ à¤œà¤¬ à¤†à¤ª à¤‡à¤¸à¥‡ à¤­à¥‡à¤œà¤¨à¤¾ à¤šà¥à¤¨à¤¤à¥‡ à¤¹à¥ˆà¤‚à¥¤",
  "This tool is for health screening and self-reflection. It is not a diagnosis or medical advice.": "à¤¯à¤¹ à¤‰à¤ªà¤•à¤°à¤£ à¤¸à¥à¤µà¤¾à¤¸à¥à¤¥à¥à¤¯ à¤œà¤¾à¤à¤š à¤”à¤° à¤†à¤¤à¥à¤®-à¤šà¤¿à¤‚à¤¤à¤¨ à¤•à¥‡ à¤²à¤¿à¤ à¤¹à¥ˆà¥¤ à¤¯à¤¹ à¤¨à¤¿à¤¦à¤¾à¤¨ à¤¯à¤¾ à¤šà¤¿à¤•à¤¿à¤¤à¥à¤¸à¤¾ à¤¸à¤²à¤¾à¤¹ à¤¨à¤¹à¥€à¤‚ à¤¹à¥ˆà¥¤",
  "Name is required.": "à¤¨à¤¾à¤® à¤†à¤µà¤¶à¥à¤¯à¤• à¤¹à¥ˆà¥¤",
  "Mobile number is required.": "à¤®à¥‹à¤¬à¤¾à¤‡à¤² à¤¨à¤‚à¤¬à¤° à¤†à¤µà¤¶à¥à¤¯à¤• à¤¹à¥ˆà¥¤",
  "Enter a valid mobile number.": "à¤®à¤¾à¤¨à¥à¤¯ à¤®à¥‹à¤¬à¤¾à¤‡à¤² à¤¨à¤‚à¤¬à¤° à¤¦à¤°à¥à¤œ à¤•à¤°à¥‡à¤‚à¥¤",
  "Age is required.": "à¤†à¤¯à¥ à¤†à¤µà¤¶à¥à¤¯à¤• à¤¹à¥ˆà¥¤",
  "Age must be between 1 and 120.": "à¤†à¤¯à¥ 1 à¤¸à¥‡ 120 à¤•à¥‡ à¤¬à¥€à¤š à¤¹à¥‹à¤¨à¥€ à¤šà¤¾à¤¹à¤¿à¤à¥¤",
  "Please select a gender.": "à¤•à¥ƒà¤ªà¤¯à¤¾ à¤²à¤¿à¤‚à¤— à¤šà¥à¤¨à¥‡à¤‚à¥¤",
  "Systolic BP must be 70â€“250 mmHg.": "à¤¸à¤¿à¤¸à¥à¤Ÿà¥‹à¤²à¤¿à¤• BP 70â€“250 mmHg à¤¹à¥‹à¤¨à¤¾ à¤šà¤¾à¤¹à¤¿à¤à¥¤",
  "Diastolic BP must be 40â€“150 mmHg.": "à¤¡à¤¾à¤¯à¤¸à¥à¤Ÿà¥‹à¤²à¤¿à¤• BP 40â€“150 mmHg à¤¹à¥‹à¤¨à¤¾ à¤šà¤¾à¤¹à¤¿à¤à¥¤",
  "Enter both systolic and diastolic BP.": "à¤¸à¤¿à¤¸à¥à¤Ÿà¥‹à¤²à¤¿à¤• à¤”à¤° à¤¡à¤¾à¤¯à¤¸à¥à¤Ÿà¥‹à¤²à¤¿à¤• à¤¦à¥‹à¤¨à¥‹à¤‚ BP à¤¦à¤°à¥à¤œ à¤•à¤°à¥‡à¤‚à¥¤",
  "Systolic should be higher than diastolic.": "à¤¸à¤¿à¤¸à¥à¤Ÿà¥‹à¤²à¤¿à¤•, à¤¡à¤¾à¤¯à¤¸à¥à¤Ÿà¥‹à¤²à¤¿à¤• à¤¸à¥‡ à¤…à¤§à¤¿à¤• à¤¹à¥‹à¤¨à¤¾ à¤šà¤¾à¤¹à¤¿à¤à¥¤",
  "Heart rate must be 30â€“220 BPM.": "à¤¹à¥ƒà¤¦à¤¯ à¤—à¤¤à¤¿ 30â€“220 BPM à¤¹à¥‹à¤¨à¥€ à¤šà¤¾à¤¹à¤¿à¤à¥¤",
  "Weight must be 10â€“300 kg.": "à¤µà¤œà¤¼à¤¨ 10â€“300 à¤•à¤¿à¤—à¥à¤°à¤¾ à¤¹à¥‹à¤¨à¤¾ à¤šà¤¾à¤¹à¤¿à¤à¥¤",
  "Height must be 50â€“250 cm.": "à¤Šà¤à¤šà¤¾à¤ˆ 50â€“250 à¤¸à¥‡à¤®à¥€ à¤¹à¥‹à¤¨à¥€ à¤šà¤¾à¤¹à¤¿à¤à¥¤",
  "Consent is required to save and share your report.": "à¤°à¤¿à¤ªà¥‹à¤°à¥à¤Ÿ à¤¸à¤¹à¥‡à¤œà¤¨à¥‡ à¤”à¤° à¤¸à¤¾à¤à¤¾ à¤•à¤°à¤¨à¥‡ à¤•à¥‡ à¤²à¤¿à¤ à¤¸à¤¹à¤®à¤¤à¤¿ à¤†à¤µà¤¶à¥à¤¯à¤• à¤¹à¥ˆà¥¤",
  "Please fix the highlighted fields before saving.": "à¤¸à¤¹à¥‡à¤œà¤¨à¥‡ à¤¸à¥‡ à¤ªà¤¹à¤²à¥‡ à¤¹à¤¾à¤‡à¤²à¤¾à¤‡à¤Ÿ à¤•à¤¿à¤ à¤—à¤ à¤«à¤¼à¥€à¤²à¥à¤¡ à¤ à¥€à¤• à¤•à¤°à¥‡à¤‚à¥¤",
  "Could not save your health report. Please try again.": "à¤¸à¥à¤µà¤¾à¤¸à¥à¤¥à¥à¤¯ à¤°à¤¿à¤ªà¥‹à¤°à¥à¤Ÿ à¤¸à¤¹à¥‡à¤œà¥€ à¤¨à¤¹à¥€à¤‚ à¤œà¤¾ à¤¸à¤•à¥€à¥¤ à¤•à¥ƒà¤ªà¤¯à¤¾ à¤ªà¥à¤¨à¤ƒ à¤ªà¥à¤°à¤¯à¤¾à¤¸ à¤•à¤°à¥‡à¤‚à¥¤",
  "Unable to reach the report service. Please check your connection and try again.": "à¤°à¤¿à¤ªà¥‹à¤°à¥à¤Ÿ à¤¸à¥‡à¤µà¤¾ à¤¤à¤• à¤ªà¤¹à¥à¤à¤šà¤¾ à¤¨à¤¹à¥€à¤‚ à¤œà¤¾ à¤¸à¤•à¤¾à¥¤ à¤•à¥ƒà¤ªà¤¯à¤¾ à¤…à¤ªà¤¨à¤¾ à¤•à¤¨à¥‡à¤•à¥à¤¶à¤¨ à¤œà¤¾à¤à¤šà¥‡à¤‚ à¤”à¤° à¤ªà¥à¤¨à¤ƒ à¤ªà¥à¤°à¤¯à¤¾à¤¸ à¤•à¤°à¥‡à¤‚à¥¤",
  Underweight: "à¤•à¤® à¤µà¤œà¤¼à¤¨",
  "Healthy Weight": "à¤¸à¥à¤µà¤¸à¥à¤¥ à¤µà¤œà¤¼à¤¨",
  Overweight: "à¤…à¤§à¤¿à¤• à¤µà¤œà¤¼à¤¨",
  Obesity: "à¤®à¥‹à¤Ÿà¤¾à¤ªà¤¾",
  "Hypertensive Emergency": "à¤‰à¤šà¥à¤š à¤°à¤•à¥à¤¤à¤šà¤¾à¤ª à¤†à¤ªà¤¾à¤¤à¤•à¤¾à¤²",
  "Stage 2 Hypertension": "à¤šà¤°à¤£ 2 à¤‰à¤šà¥à¤š à¤°à¤•à¥à¤¤à¤šà¤¾à¤ª",
  "Stage 1 Hypertension": "à¤šà¤°à¤£ 1 à¤‰à¤šà¥à¤š à¤°à¤•à¥à¤¤à¤šà¤¾à¤ª",
  Elevated: "à¤¬à¤¢à¤¼à¤¾ à¤¹à¥à¤†",
  Normal: "à¤¸à¤¾à¤®à¤¾à¤¨à¥à¤¯",
  "Low pulse": "à¤•à¤® à¤¨à¤¾à¤¡à¤¼à¥€ à¤—à¤¤à¤¿",
  "High pulse": "à¤…à¤§à¤¿à¤• à¤¨à¤¾à¤¡à¤¼à¥€ à¤—à¤¤à¤¿",
};

type Step = 1 | 2 | 3 | 4;
type FormState = {
  fullName: string; mobileNumber: string; age: string; gender: string;
  systolicBp: string; diastolicBp: string; heartRate: string;
  weightKg: string; heightCm: string;
  consentGiven: boolean;
};

const initialForm: FormState = {
  fullName: "", mobileNumber: "", age: "", gender: "",
  systolicBp: "", diastolicBp: "", heartRate: "", weightKg: "", heightCm: "",
  consentGiven: false,
};

function num(v: string) { if (!v.trim()) return null; const n = Number(v); return Number.isFinite(n) ? n : null; }
function calcBmi(heightCm: number | null, weightKg: number | null) {
  if (!heightCm || !weightKg || heightCm <= 0 || weightKg <= 0) return null;
  return Math.round((weightKg / (heightCm / 100) ** 2) * 100) / 100;
}
function fmtDateTime(d = new Date()) { return d.toLocaleString("en-IN", { timeZone: "Asia/Kolkata", hour12: true }); }
function categoryBmi(v: number) { if (v < 18.5) return "Underweight"; if (v < 25) return "Healthy Weight"; if (v < 30) return "Overweight"; return "Obesity"; }
function categoryBp(sys: number, dia: number) {
  if (sys > 180 || dia > 120) return "Hypertensive Emergency";
  if (sys >= 140 || dia >= 90) return "Stage 2 Hypertension";
  if ((sys >= 130 && sys <= 139) || (dia >= 80 && dia <= 89)) return "Stage 1 Hypertension";
  if (sys >= 120 && sys <= 129 && dia < 80) return "Elevated";
  return "Normal";
}
function categoryPulse(v: number) { if (v < 60) return "Low pulse"; if (v <= 100) return "Normal"; return "High pulse"; }

const STATUS_STYLE: Record<ScaleStatus, { row: string; pill: string; label: string }> = {
  green: {
    row: "border-emerald-200 bg-emerald-50/70",
    pill: "border-emerald-300 bg-emerald-100 text-emerald-800",
    label: "Good habit",
  },
  yellow: {
    row: "border-amber-200 bg-amber-50/70",
    pill: "border-amber-300 bg-amber-100 text-amber-900",
    label: "Moderate risk",
  },
  red: {
    row: "border-red-200 bg-red-50/70",
    pill: "border-red-300 bg-red-100 text-red-800",
    label: "High priority",
  },
};

const BAND_STYLE: Record<ScaleStatus, string> = {
  green: "border-emerald-300 bg-emerald-50 text-emerald-800",
  yellow: "border-amber-300 bg-amber-50 text-amber-900",
  red: "border-red-300 bg-red-50 text-red-800",
};

function makeReportText(args: { patientCode: string; form: FormState; bmi: number | null; lifestyleScore: number; answers: number[]; language: ReportLanguage; createdAt: string; }) {
  const { patientCode, form, bmi, lifestyleScore, answers, language, createdAt } = args;
  const bp = form.systolicBp && form.diastolicBp ? `${form.systolicBp}/${form.diastolicBp} mmHg` : (form.systolicBp || form.diastolicBp ? `${form.systolicBp || "-"}/${form.diastolicBp || "-"} mmHg` : "-");
  return [
    "HEALTH SCREENING REPORT",
    "",
    `Patient ID: ${patientCode}`,
    `Name: ${form.fullName}`,
    `Age: ${form.age}`,
    `Gender: ${form.gender}`,
    "",
    "Health Measurements",
    `- Blood Pressure: ${bp}`,
    `- Heart Rate: ${form.heartRate || "-"} BPM`,
    `- Weight: ${form.weightKg || "-"} kg`,
    `- Height: ${form.heightCm || "-"} cm`,
    `- BMI: ${bmi ?? "-"}`,
    `- Lifestyle Assessment Score: ${lifestyleScore}/21`,
    ...getLifestyleReportLines(answers, language),
    "",
    `Report Date: ${createdAt}`,
    "",
    "Disclaimer: This report contains recorded health measurements and is not a medical diagnosis. Please consult a qualified healthcare professional for interpretation.",
  ].filter((l) => l !== null).join("\n");
}

async function copyText(text: string) {
  if (navigator.clipboard?.writeText) { await navigator.clipboard.writeText(text); return; }
  const ta = document.createElement("textarea");
  ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
  document.body.appendChild(ta); ta.select(); document.execCommand("copy"); document.body.removeChild(ta);
}

export default function ScoreQuestionnaire() {
  const language = useSyncExternalStore(
    subscribeToLanguage,
    getStoredLanguage,
    getServerLanguage,
  );
  const [step, setStep] = useState<Step>(1);
  const [form, setForm] = useState<FormState>(initialForm);
  const [answers, setAnswers] = useState<number[]>(LIFESTYLE_QUESTIONS.map(() => 0));
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{ patientCode: string; reportText: string; createdAt: string } | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    document.documentElement.lang = language;
    return () => {
      document.documentElement.lang = "en";
    };
  }, [language]);

  const t = (text: string, vars?: Record<string, string | number>) => {
    let output = language === "hi" ? (HI[text] ?? text) : text;
    if (vars) {
      for (const [key, value] of Object.entries(vars)) {
        output = output.replaceAll(`{${key}}`, String(value));
      }
    }
    return output;
  };

  const toggleLanguage = () => {
    setStoredLanguage(language === "en" ? "hi" : "en");
  };

  const height = num(form.heightCm);
  const weight = num(form.weightKg);
  const systolic = num(form.systolicBp);
  const diastolic = num(form.diastolicBp);
  const pulse = num(form.heartRate);
  const bmi = useMemo(() => calcBmi(height, weight), [height, weight]);
  const lifestyleScore = useMemo(() => answers.reduce((s, v) => s + v, 0), [answers]);
  const lifestyleBand = getScoreBand(lifestyleScore, language);

  function setField<K extends keyof FormState>(key: K, value: FormState[K]) { setForm((p) => ({ ...p, [key]: value })); }
  function touch(key: string) { setTouched((p) => ({ ...p, [key]: true })); }

  const errors: Record<string, string> = {};
  if (!form.fullName.trim()) errors.fullName = t("Name is required.");
  const mobileDigits = form.mobileNumber.replace(/\D/g, "");
  if (!mobileDigits) errors.mobileNumber = t("Mobile number is required.");
  else if (mobileDigits.length < 8 || mobileDigits.length > 15) errors.mobileNumber = t("Enter a valid mobile number.");
  const ageN = num(form.age);
  if (ageN === null) errors.age = t("Age is required.");
  else if (ageN < 1 || ageN > 120) errors.age = t("Age must be between 1 and 120.");
  if (!form.gender) errors.gender = t("Please select a gender.");
  if (systolic !== null && (systolic < 70 || systolic > 250)) errors.systolicBp = t("Systolic BP must be 70â€“250 mmHg.");
  if (diastolic !== null && (diastolic < 40 || diastolic > 150)) errors.diastolicBp = t("Diastolic BP must be 40â€“150 mmHg.");
  if ((form.systolicBp.trim() && !form.diastolicBp.trim()) || (!form.systolicBp.trim() && form.diastolicBp.trim())) errors.diastolicBp = errors.diastolicBp || t("Enter both systolic and diastolic BP.");
  if (systolic !== null && diastolic !== null && systolic <= diastolic) errors.diastolicBp = t("Systolic should be higher than diastolic.");
  if (pulse !== null && (pulse < 30 || pulse > 220)) errors.heartRate = t("Heart rate must be 30â€“220 BPM.");
  if (weight !== null && (weight < 10 || weight > 300)) errors.weightKg = t("Weight must be 10â€“300 kg.");
  if (height !== null && (height < 50 || height > 250)) errors.heightCm = t("Height must be 50â€“250 cm.");
  if (!form.consentGiven) errors.consentGiven = t("Consent is required to save and share your report.");

  function canGoNext(current: Step) {
    if (current === 1) return !errors.fullName && !errors.mobileNumber && !errors.age && !errors.gender;
    if (current === 2) return !errors.systolicBp && !errors.diastolicBp && !errors.heartRate && !errors.weightKg && !errors.heightCm;
    return true;
  }
  function markStep(s: Step) {
    const map: Record<Step, string[]> = { 1: ["fullName", "mobileNumber", "age", "gender"], 2: ["systolicBp","diastolicBp","heartRate","weightKg","heightCm"], 3: [], 4: ["consentGiven"] };
    const m: Record<string, boolean> = {}; for (const k of map[s]) m[k] = true; setTouched((p) => ({ ...p, ...m }));
  }
  function goNext() { markStep(step); if (!canGoNext(step)) return; setStep((s) => (Math.min(4, s + 1) as Step)); window.requestAnimationFrame(() => document.getElementById("assessment-flow")?.scrollIntoView({ behavior: "smooth", block: "start" })); }
  function goBack() { setStep((s) => (Math.max(1, s - 1) as Step)); }

  async function handleSubmit() {
    const all: Record<string, boolean> = {};
    for (const k of [...Object.keys(errors), "fullName","mobileNumber","age","gender","consentGiven"]) all[k] = true;
    setTouched((p) => ({ ...p, ...all }));
    if (Object.keys(errors).length > 0) { setSubmitError(t("Please fix the highlighted fields before saving.")); setStep(1); return; }
    setSubmitError(""); setSubmitting(true);
    // Open a window synchronously on the save click to avoid popup blockers,
    // then navigate it to WhatsApp after the report is saved.
    const waWindow = window.open("about:blank", "_blank");
    try {
      const res = await fetch("/api/health-screenings", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...form, lifestyleScore, lifestyleAnswers: answers, language }) });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) throw new Error(json?.error || t("Could not save your health report. Please try again."));
      const reportText = json.reportText || makeReportText({ patientCode: json.patient?.patientCode || "HLT-0000", form, bmi, lifestyleScore, answers, language, createdAt: fmtDateTime() });
      const patientCode = json.patient?.patientCode || "HLT-0000";
      setResult({ patientCode, reportText, createdAt: json.record?.createdAt || new Date().toISOString() });
      window.requestAnimationFrame(() => document.getElementById("report-result")?.scrollIntoView({ behavior: "smooth", block: "start" }));
      // Open the Sutra Health chat with the report pre-filled.
      // The user still reviews and presses Send manually.
      const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
      const wa = isMobile
        ? `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(reportText)}`
        : `https://web.whatsapp.com/send?phone=${WHATSAPP_NUMBER}&text=${encodeURIComponent(reportText)}`;
      if (waWindow && !waWindow.closed) {
        waWindow.location.href = wa;
      } else {
        window.open(wa, "_blank", "noopener,noreferrer");
      }
    } catch (err: unknown) {
      if (waWindow && !waWindow.closed) waWindow.close();
      setSubmitError(
        err instanceof TypeError
          ? t("Unable to reach the report service. Please check your connection and try again.")
          : getErrorMessage(err, t("Could not save your health report. Please try again.")),
      );
    }
    finally { setSubmitting(false); }
  }

  async function handleCopy() { if (!result) return; await copyText(result.reportText); setCopied(true); setTimeout(() => setCopied(false), 2000); }
  function handleWhatsAppShare() {
    if (!result) return;
    const text = result.reportText;
    window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
  }
  function startEdit() { setResult(null); setStep(1); window.requestAnimationFrame(() => document.getElementById("assessment-flow")?.scrollIntoView({ behavior: "smooth", block: "start" })); }

  const bpCategory = systolic !== null && diastolic !== null && !errors.systolicBp && !errors.diastolicBp ? categoryBp(systolic, diastolic) : null;
  const pulseCategory = pulse !== null && !errors.heartRate ? categoryPulse(pulse) : null;
  const bmiCategory = bmi !== null ? categoryBmi(bmi) : null;
  const stepLabels = ["Personal details", "Health measurements", "Lifestyle assessment", "Review & save"];

  return (
    <main className="bg-[var(--sutra-porcelain)] text-[var(--sutra-ink)]">
      <button
        type="button"
        onClick={toggleLanguage}
        aria-label={language === "en" ? "Switch to Hindi" : "Switch to English"}
        className="fixed right-4 top-[88px] z-50 inline-flex min-h-11 items-center gap-2 border border-[var(--sutra-border-strong)] bg-white/95 px-4 text-sm font-semibold text-[var(--sutra-teal)] shadow-lg backdrop-blur transition-colors hover:bg-[var(--sutra-pale-sage)] sm:right-6"
      >
        <Languages size={16} strokeWidth={1.8} aria-hidden="true" />
        <span className="flex items-center gap-1.5">
          <span className={language === "en" ? "font-bold text-[var(--sutra-teal)]" : "text-[var(--sutra-muted)]"}>English</span>
          <span aria-hidden="true" className="text-[var(--sutra-muted)]">/</span>
          <span className={language === "hi" ? "font-bold text-[var(--sutra-teal)]" : "text-[var(--sutra-muted)]"}>à¤¹à¤¿à¤‚à¤¦à¥€</span>
        </span>
      </button>

      <section aria-labelledby="assessment-title" className="relative flex min-h-[min(560px,calc(100svh-80px))] items-end overflow-hidden bg-[#172D29]">
        <div aria-hidden="true" className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: "url('/images/hero.webp')" }} />
        <div aria-hidden="true" className="absolute inset-0 bg-[#101C19]/55" />
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-[#101C19]/85 via-[#101C19]/55 to-[#101C19]/20" />
        <Container>
          <div className="relative z-10 max-w-4xl py-16 sm:py-20 lg:py-24">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-white/75">{t("Health screening & lifestyle assessment")}</p>
            <h1 id="assessment-title" className="mt-5 max-w-4xl font-[var(--font-serif)] text-[40px] font-medium leading-[1.02] tracking-[-0.04em] text-white sm:text-6xl">{t("Your Health Report, made simple")}</h1>
            <p className="mt-6 max-w-2xl text-base leading-7 text-white/85 sm:text-lg">{t("Fill in your details, answer 21 quick lifestyle questions, and get a complete health report you can save and share on WhatsApp.")}</p>
            <a href="#assessment-flow" className="mt-8 inline-flex min-h-12 items-center bg-[#F7F5EF] px-6 text-sm font-semibold text-[#17413D] transition-colors hover:bg-white">{t("Start")} <span aria-hidden="true" className="ml-3">â†’</span></a>
          </div>
        </Container>
      </section>

      <section id="assessment-flow" className="scroll-mt-24">
        <Container>
          <div className="mx-auto max-w-5xl py-10 sm:py-14">
            <ol className="grid grid-cols-2 gap-3 sm:grid-cols-4" aria-label="Progress">
              {stepLabels.map((label, i) => {
                const n = (i + 1) as Step; const active = step === n; const done = step > n || !!result;
                return (
                  <li key={label} className={`border px-3 py-3 ${active ? "border-[var(--sutra-teal)] bg-white" : done ? "border-[var(--sutra-teal)]/30 bg-[var(--sutra-pale-sage)]" : "border-[var(--sutra-border)] bg-white/70"}`}>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--sutra-muted)]">{t("Step {n}", { n })}</p>
                    <p className={`mt-1 text-sm font-medium ${active ? "text-[var(--sutra-teal)]" : "text-[var(--sutra-ink)]"}`}>{t(label)}</p>
                  </li>
                );
              })}
            </ol>

            {!result && (
              <div className="mt-8 border border-[var(--sutra-border)] bg-white p-5 sm:p-8">
                {step === 1 && (
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.15em] text-[var(--sutra-muted)]">{t("Step {n} of 4", { n: 1 })}</p>
                    <h2 className="mt-2 font-[var(--font-serif)] text-3xl sm:text-4xl">{t("Personal details")}</h2>
                    <p className="mt-3 text-sm leading-6 text-[var(--sutra-muted)]">{t("We use this to create your Patient ID and health report. Your details are kept private.")}</p>
                    <div className="mt-8 grid gap-5 sm:grid-cols-2">
                      <Field label={t("Name *")} id="fullName" error={touched.fullName ? errors.fullName : undefined}><input id="fullName" value={form.fullName} onChange={(e) => setField("fullName", e.target.value)} onBlur={() => touch("fullName")} className={inputClass(!!(touched.fullName && errors.fullName))} placeholder={t("Your name")} autoComplete="name" /></Field>
                      <Field label={t("Mobile number *")} id="mobileNumber" error={touched.mobileNumber ? errors.mobileNumber : undefined}><input id="mobileNumber" value={form.mobileNumber} onChange={(e) => setField("mobileNumber", e.target.value)} onBlur={() => touch("mobileNumber")} className={inputClass(!!(touched.mobileNumber && errors.mobileNumber))} placeholder={t("e.g. 9876543210")} inputMode="tel" autoComplete="tel" /></Field>
                      <Field label={t("Age *")} id="age" error={touched.age ? errors.age : undefined}><input id="age" type="number" min={1} max={120} value={form.age} onChange={(e) => setField("age", e.target.value)} onBlur={() => touch("age")} className={inputClass(!!(touched.age && errors.age))} placeholder={t("Years")} inputMode="numeric" /></Field>
                      <Field label={t("Gender *")} id="gender" error={touched.gender ? errors.gender : undefined}>
                        <select id="gender" value={form.gender} onChange={(e) => setField("gender", e.target.value)} onBlur={() => touch("gender")} className={inputClass(!!(touched.gender && errors.gender))}>
                          <option value="">{t("Select gender")}</option><option value="Female">{t("Female")}</option><option value="Male">{t("Male")}</option><option value="Other">{t("Other")}</option><option value="Prefer not to say">{t("Prefer not to say")}</option>
                        </select>
                      </Field>
                    </div>
                  </div>
                )}

                {step === 2 && (
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.15em] text-[var(--sutra-muted)]">{t("Step {n} of 4", { n: 2 })}</p>
                    <h2 className="mt-2 font-[var(--font-serif)] text-3xl sm:text-4xl">{t("Health measurements")}</h2>
                    <p className="mt-3 text-sm leading-6 text-[var(--sutra-muted)]">{t("Enter what you know. All fields here are optional, but more details make a better report. BMI is calculated automatically.")}</p>
                    <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                      <Field label={t("Systolic BP (mmHg)")} id="systolicBp" error={touched.systolicBp ? errors.systolicBp : undefined}><input id="systolicBp" type="number" inputMode="numeric" min={70} max={250} value={form.systolicBp} onChange={(e) => { setField("systolicBp", e.target.value); touch("systolicBp"); touch("diastolicBp"); }} onBlur={() => touch("systolicBp")} className={inputClass(!!(touched.systolicBp && errors.systolicBp))} placeholder={t("e.g. 120")} /></Field>
                      <Field label={t("Diastolic BP (mmHg)")} id="diastolicBp" error={touched.diastolicBp ? errors.diastolicBp : undefined}><input id="diastolicBp" type="number" inputMode="numeric" min={40} max={150} value={form.diastolicBp} onChange={(e) => { setField("diastolicBp", e.target.value); touch("systolicBp"); touch("diastolicBp"); }} onBlur={() => touch("diastolicBp")} className={inputClass(!!(touched.diastolicBp && errors.diastolicBp))} placeholder={t("e.g. 80")} /></Field>
                      <Field label={t("Heart rate (BPM)")} id="heartRate" error={touched.heartRate ? errors.heartRate : undefined}><input id="heartRate" type="number" inputMode="numeric" min={30} max={220} value={form.heartRate} onChange={(e) => setField("heartRate", e.target.value)} onBlur={() => touch("heartRate")} className={inputClass(!!(touched.heartRate && errors.heartRate))} placeholder={t("e.g. 72")} /></Field>
                      <Field label={t("Weight (kg)")} id="weightKg" error={touched.weightKg ? errors.weightKg : undefined}><input id="weightKg" type="number" inputMode="decimal" step="0.1" min={10} max={300} value={form.weightKg} onChange={(e) => setField("weightKg", e.target.value)} onBlur={() => touch("weightKg")} className={inputClass(!!(touched.weightKg && errors.weightKg))} placeholder={t("e.g. 65")} /></Field>
                      <Field label={t("Height (cm)")} id="heightCm" error={touched.heightCm ? errors.heightCm : undefined}><input id="heightCm" type="number" inputMode="decimal" step="0.1" min={50} max={250} value={form.heightCm} onChange={(e) => setField("heightCm", e.target.value)} onBlur={() => touch("heightCm")} className={inputClass(!!(touched.heightCm && errors.heightCm))} placeholder={t("e.g. 170")} /></Field>
                      <Field label={t("BMI (auto-calculated)")} id="bmi"><input id="bmi" readOnly value={bmi === null ? "â€”" : bmi.toFixed(2)} className="mt-2 h-12 w-full border border-[var(--sutra-border-strong)] bg-[var(--sutra-pale-sage)] px-4 font-[var(--font-serif)] text-xl text-[var(--sutra-teal)] outline-none" /></Field>
                    </div>
                    <div className="mt-6 flex flex-wrap gap-2 text-xs">{bpCategory && <Badge label={t("BP: {category}", { category: t(bpCategory) })} />}{pulseCategory && <Badge label={t("Pulse: {category}", { category: t(pulseCategory) })} />}{bmiCategory && <Badge label={t("BMI: {category}", { category: t(bmiCategory) })} />}</div>
                  </div>
                )}

                {step === 3 && (
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.15em] text-[var(--sutra-muted)]">{t("Step {n} of 4", { n: 3 })}</p>
                    <h2 className="mt-2 font-[var(--font-serif)] text-3xl sm:text-4xl">{t("Lifestyle assessment (21 questions)")}</h2>
                    <p className="mt-3 text-sm leading-6 text-[var(--sutra-muted)]">{t("Choose Yes or No based on your usual routine. Your score updates automatically.")}</p>
                    <div className={`mt-6 flex flex-wrap items-center justify-between gap-3 border px-4 py-3 ${BAND_STYLE[lifestyleBand.status]}`}>
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-[0.12em]">{t("Current lifestyle score")}</p>
                        <p className="mt-1 text-sm font-medium">{t(lifestyleBand.label)}</p>
                      </div>
                      <span className="font-[var(--font-serif)] text-3xl">{lifestyleScore}<span className="text-base opacity-70"> / 21</span></span>
                    </div>
                    <div className="mt-6 space-y-3">
                      {LIFESTYLE_QUESTIONS.map((q, index) => {
                        const yesValue = index < 7 ? 0 : 1; const noValue = index < 7 ? 1 : 0;
                        const qText = language === "hi" ? q.hi : q.en;
                        const status = getAnswerStatus(index, answers[index]);
                        const style = STATUS_STYLE[status];
                        return (
                          <fieldset key={index} className={`grid gap-4 border px-4 py-4 sm:grid-cols-[minmax(0,1fr)_170px] sm:items-center ${style.row}`}>
                            <legend className="sr-only">{t("Question {n}", { n: index + 1 })}</legend>
                            <div className="grid grid-cols-[30px_minmax(0,1fr)] gap-3">
                              <span className="pt-0.5 font-[var(--font-serif)] text-sm text-[var(--sutra-sand)]">{String(index + 1).padStart(2, "0")}</span>
                              <div>
                                <p className="text-sm font-medium leading-6 text-[var(--sutra-ink)]">{qText}</p>
                                <span className={`mt-2 inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${style.pill}`}>{t(style.label)}</span>
                              </div>
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                              {[[t("Yes"), yesValue], [t("No"), noValue]].map(([label, value]) => {
                                const selected = answers[index] === value;
                                return (
                                  <label key={String(label)} className="cursor-pointer">
                                    <input type="radio" name={`q-${index}`} className="peer sr-only" checked={selected} onChange={() => setAnswers((prev) => prev.map((a, i) => (i === index ? Number(value) : a)))} />
                                    <span className={`flex min-h-10 items-center justify-center border px-3 text-sm font-medium ${selected ? "border-[var(--sutra-teal)] bg-[var(--sutra-teal)] text-white" : "border-[var(--sutra-border-strong)] bg-white text-[var(--sutra-muted)] hover:border-[var(--sutra-teal)]"}`}>{label}</span>
                                  </label>
                                );
                              })}
                            </div>
                          </fieldset>
                        );
                      })}
                    </div>
                  </div>
                )}

                {step === 4 && (
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.15em] text-[var(--sutra-muted)]">{t("Step {n} of 4", { n: 4 })}</p>
                    <h2 className="mt-2 font-[var(--font-serif)] text-3xl sm:text-4xl">{t("Review & save your report")}</h2>
                    <p className="mt-3 text-sm leading-6 text-[var(--sutra-muted)]">{t("Check your details. When you save, a Patient ID and a text health report will be generated.")}</p>
                    <div className="mt-8 grid gap-6 lg:grid-cols-2">
                      <ReviewBlock title={t("Personal details")}>
                        <ReviewRow label={t("Name")} value={form.fullName || "-"} /><ReviewRow label={t("Mobile")} value={form.mobileNumber || "-"} />
                        <ReviewRow label={t("Age / Gender")} value={`${form.age || "-"} / ${form.gender ? t(form.gender) : "-"}`} />
                      </ReviewBlock>
                      <ReviewBlock title={t("Health measurements")}>
                        <ReviewRow label={t("Blood pressure")} value={form.systolicBp && form.diastolicBp ? `${form.systolicBp}/${form.diastolicBp} mmHg` : "-"} />
                        <ReviewRow label={t("Heart rate")} value={form.heartRate ? `${form.heartRate} BPM` : "-"} />
                        <ReviewRow label={t("Weight / Height")} value={`${form.weightKg || "-"} kg / ${form.heightCm || "-"} cm`} />
                        <ReviewRow label={t("BMI")} value={bmi !== null ? `${bmi.toFixed(2)} (${bmiCategory ? t(bmiCategory) : "-"})` : "-"} />
                        <ReviewRow label={t("Lifestyle score")} value={`${lifestyleScore} / 21`} />
                      </ReviewBlock>
                    </div>
                    <div className="mt-6">
                      <div className="border border-[var(--sutra-border)] bg-[var(--sutra-pale-sage)] p-5">
                        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--sutra-muted)]">{t("Consent (required)")}</p>
                        <label className="mt-4 flex gap-3 text-sm leading-6 text-[var(--sutra-ink)]">
                          <input type="checkbox" checked={form.consentGiven} onChange={(e) => { setField("consentGiven", e.target.checked); touch("consentGiven"); }} className="mt-1 h-4 w-4 accent-[#173F35]" />
                          <span>{t("I confirm the information I provided is accurate to the best of my knowledge, and I consent to Sutra Health storing it for health screening and follow-up.")}</span>
                        </label>
                        {touched.consentGiven && errors.consentGiven && <p className="mt-2 text-xs text-red-700">{errors.consentGiven}</p>}
                        <p className="mt-4 text-xs leading-5 text-[var(--sutra-muted)]">{t("This report is for health screening support. It is not a medical diagnosis.")}</p>
                      </div>
                    </div>
                    {submitError && <div className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{submitError}</div>}
                  </div>
                )}

                <div className="mt-8 flex flex-col gap-3 border-t border-[var(--sutra-border)] pt-6 sm:flex-row sm:items-center sm:justify-between">
                  <button type="button" onClick={goBack} disabled={step === 1 || submitting} className="inline-flex min-h-11 items-center justify-center border border-[var(--sutra-border-strong)] px-5 py-3 text-sm font-medium text-[var(--sutra-ink)] disabled:opacity-40">{t("Back")}</button>
                  {step < 4 ? (
                    <button type="button" onClick={goNext} className="inline-flex min-h-11 items-center justify-center bg-[var(--sutra-teal)] px-6 py-3 text-sm font-semibold text-white hover:bg-[var(--sutra-teal-hover)]">{t("Continue")} <span aria-hidden="true" className="ml-2">â†’</span></button>
                  ) : (
                    <button type="button" onClick={handleSubmit} disabled={submitting} className="inline-flex min-h-11 items-center justify-center bg-[var(--sutra-teal)] px-6 py-3 text-sm font-semibold text-white hover:bg-[var(--sutra-teal-hover)] disabled:opacity-60">{submitting ? t("Saving report...") : t("Save & generate report")}</button>
                  )}
                </div>
              </div>
            )}

            {result && (
              <div id="report-result" className="mt-8 scroll-mt-24 border border-[var(--sutra-border-strong)] bg-white p-5 sm:p-8">
                <div className="flex flex-col gap-4 border-b border-[var(--sutra-border)] pb-6 sm:flex-row sm:items-end sm:justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.15em] text-[#2F7A5E]">{t("Registration successful")}</p>
                    <h2 className="mt-2 font-[var(--font-serif)] text-3xl sm:text-4xl text-[var(--sutra-ink)]">{t("Your health report is ready")}</h2>
                    <p className="mt-2 text-sm text-[var(--sutra-muted)]">{t("Your details were saved securely. You can share the report on WhatsApp or copy it.")}</p>
                  </div>
                  <div className="border border-[var(--sutra-border)] bg-[var(--sutra-pale-sage)] px-4 py-3">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--sutra-muted)]">{t("Patient ID")}</p>
                    <p className="mt-1 font-[var(--font-serif)] text-2xl text-[var(--sutra-teal)]">{result.patientCode}</p>
                  </div>
                </div>
                <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--sutra-muted)]">{t("Complete health report")}</p>
                    <textarea readOnly value={result.reportText} className="mt-3 min-h-[420px] w-full rounded-none border border-[var(--sutra-border-strong)] bg-[#FCFCFA] p-4 font-mono text-[13px] leading-6 text-[var(--sutra-ink)] outline-none" aria-label={t("Health report text")} />
                    <p className="mt-3 text-xs leading-5 text-[var(--sutra-muted)]">{t("Review the message before sending. WhatsApp will open the Sutra Health chat with this report pre-filled â€” you must press Send yourself.")}</p>
                  </div>
                  <div className="space-y-3">
                    <button type="button" onClick={handleWhatsAppShare} className="inline-flex min-h-12 w-full items-center justify-center bg-[#1F8F5F] px-5 py-3 text-sm font-semibold text-white hover:bg-[#18734C]">{t("Share on WhatsApp")}</button>
                    <button type="button" onClick={handleCopy} className="inline-flex min-h-12 w-full items-center justify-center border border-[var(--sutra-border-strong)] bg-white px-5 py-3 text-sm font-semibold text-[var(--sutra-ink)] hover:bg-[var(--sutra-pale-sage)]">{copied ? t("Copied") : t("Copy report")}</button>
                    <button type="button" onClick={startEdit} className="inline-flex min-h-12 w-full items-center justify-center border border-[var(--sutra-border-strong)] bg-white px-5 py-3 text-sm font-medium text-[var(--sutra-ink)] hover:bg-[var(--sutra-pale-sage)]">{t("Edit details")}</button>
                    <div className="border border-[var(--sutra-border)] bg-[var(--sutra-pale-sage)] p-4 text-xs leading-5 text-[var(--sutra-muted)]">
                      <p className="font-semibold text-[var(--sutra-ink)]">{t("Privacy")}</p>
                      <p className="mt-1">{t("No private report link is created. The report is shared only as text when you choose to send it.")}</p>
                    </div>
                  </div>
                </div>

                <div className="mt-6 border border-emerald-200 bg-emerald-50 p-5 sm:p-6">
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-emerald-700">{t(getWelcomeTitle(language))}</p>
                  <p className="mt-2 text-sm leading-6 text-emerald-900">{t(getWelcomeMessage(language))}</p>
                  <Link href="/book-appointment" className="mt-4 inline-flex min-h-11 items-center justify-center bg-[var(--sutra-teal)] px-5 text-sm font-semibold text-white transition-colors hover:bg-[var(--sutra-teal-hover)]">
                    {t("Book a consultation")}
                    <span aria-hidden="true" className="ml-2">â†’</span>
                  </Link>
                </div>
              </div>
            )}

            <p className="mt-6 text-xs leading-5 text-[var(--sutra-muted)]">{t("This tool is for health screening and self-reflection. It is not a diagnosis or medical advice.")}</p>
          </div>
        </Container>
      </section>
    </main>
  );
}

function Field({ label, id, error, hint, children }: { label: string; id: string; error?: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-[var(--sutra-ink)]">{label}</label>
      {children}
      {hint && !error && <p className="mt-1.5 text-xs leading-5 text-[var(--sutra-muted)]">{hint}</p>}
      {error && <p className="mt-1.5 text-xs leading-5 text-red-700" role="alert">{error}</p>}
    </div>
  );
}
function ReviewBlock({ title, children }: { title: string; children: React.ReactNode }) {
  return (<div className="border border-[var(--sutra-border)] bg-white p-5"><p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--sutra-muted)]">{title}</p><div className="mt-4 space-y-2">{children}</div></div>);
}
function ReviewRow({ label, value }: { label: string; value: string }) {
  return (<div className="flex gap-3 text-sm"><span className="w-36 shrink-0 text-[var(--sutra-muted)]">{label}</span><span className="min-w-0 text-[var(--sutra-ink)] break-words">{value}</span></div>);
}
function Badge({ label }: { label: string }) { return <span className="inline-flex items-center rounded-full border border-[var(--sutra-border-strong)] bg-white px-3 py-1 text-[var(--sutra-muted)]">{label}</span>; }
function inputClass(invalid: boolean) { return `mt-2 h-12 w-full border bg-white px-4 text-[15px] text-[var(--sutra-ink)] outline-none transition-colors placeholder:text-[var(--sutra-muted)] focus:border-[var(--sutra-teal)] ${invalid ? "border-red-500" : "border-[var(--sutra-border-strong)]"}`; }

