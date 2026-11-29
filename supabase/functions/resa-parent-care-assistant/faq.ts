export type ParentCareReply = {
  topic: string;
  answer: string;
  escalated: boolean;
};

export function resolveParentCareReply(question: string): ParentCareReply {
  const q = question.toLowerCase().replace(/\s+/g, " ").trim();

  if (/(safeguard|abuse|assault|harm|danger|emergency|accident|hospital|urgent|missing child|child protection|unsafe)/.test(q)) {
    return {
      topic: "urgent_handoff",
      escalated: true,
      answer: "Your message may need urgent human attention. Please contact the school directly using the official contact details now. If anyone is in immediate danger or needs emergency medical help, contact the appropriate local emergency service. This automated reply does not replace urgent assistance. Your message has been made available to the school team.",
    };
  }

  if (/^(hi|hello|good morning|good afternoon|good evening|greetings)\b/.test(q)) {
    return {
      topic: "greeting",
      escalated: false,
      answer: "Hello! Thank you for contacting RESA. I can provide approved general guidance about admissions, fees, payments, attendance, results, examinations and portal access. If your request needs a school decision or access to a learner's record, the administration team will follow up.",
    };
  }

  if (/(admission|apply|application|admission form|form number|enrol|enroll)/.test(q)) {
    return {
      topic: "admissions",
      escalated: false,
      answer: "For admissions, please use the official RESA Admissions page and follow the current instructions. An admission form number is issued only after the required form payment has been successfully verified; an enquiry or unpaid request does not issue a form number. Admission decisions and document checks remain with authorised school staff. Please do not send bank details, card information, passwords or one-time codes in chat.",
    };
  }

  if (/(fee|fees|tuition|school fee|how much|price|cost)/.test(q)) {
    return {
      topic: "fees",
      escalated: false,
      answer: "I cannot confirm a current RESA fee from this automated help service. Please check the official fee information in the RESA portal or contact the school Finance Office. Do not pay into an account or use payment instructions that have not been confirmed by the school. A screenshot or transfer receipt alone does not mean a payment has been verified.",
    };
  }

  if (/(pay|payment|paystack|receipt|transaction|transfer)/.test(q)) {
    return {
      topic: "payments",
      escalated: false,
      answer: "Use only a payment option displayed inside the official RESA website or portal. Keep your transaction reference and receipt. A payment is treated as successful only after the server verifies it; a screenshot or enquiry is not proof of payment. If a verified payment is not reflected, contact the school Finance Office. Never share a card PIN, password or one-time code.",
    };
  }

  if (/(attendance|absent|absence|not in school|not present|late|resumption)/.test(q)) {
    return {
      topic: "attendance",
      escalated: true,
      answer: "Thank you for the attendance update. The school's authorised staff must review attendance records and any absence explanation. Please provide the relevant date and learner's name through the secure parent portal or directly to the school if these details are not already in this conversation. This automated reply does not alter attendance, excuse an absence or make a safeguarding decision. Your message remains available to the administration team.",
    };
  }

  if (/(result|results|exam|examination|cbt|score|grade|assignment|homework)/.test(q)) {
    return {
      topic: "academic_records",
      escalated: true,
      answer: "For results, examinations, CBT, assignments or an individual learner record, please use the appropriate RESA parent portal account. This automated help service cannot access or disclose private student records. If information appears incorrect or is not visible, an authorised school administrator or teacher must review it.",
    };
  }

  if (/(login|log in|sign in|password|portal|dashboard|account)/.test(q)) {
    return {
      topic: "account_access",
      escalated: false,
      answer: "To access RESA, use the official school portal sign-in page and the account assigned to you. If you have not activated your account, use the invitation or account-activation instructions supplied by the school. If you cannot sign in, contact an authorised administrator for identity verification. Never share your password or one-time verification code in chat.",
    };
  }

  if (/(calendar|holiday|school day|opening date|closing date|timetable|resumption date)/.test(q)) {
    return {
      topic: "calendar",
      escalated: true,
      answer: "The official RESA calendar, timetable, holidays and resumption dates are controlled by the school administration. Please check the latest published school announcement or contact the office. This automated service will not guess an unannounced date or schedule change.",
    };
  }

  if (/(contact|address|location|phone|email|customer care|customer-care)/.test(q)) {
    return {
      topic: "school_contact",
      escalated: false,
      answer: "For verified contact details and official school responses, please use the Contact or Ask RESA section on the official RESA website. This automated reply cannot make commitments on behalf of the school or confirm an unverified contact detail.",
    };
  }

  return {
    topic: "needs_human",
    escalated: true,
    answer: "Thank you for contacting RESA. I do not have an approved automated answer for this request. Your message is visible to the school team for human follow-up. Customer Care's published human availability is Monday to Friday, 8:00 a.m. to 4:00 p.m. Lagos time. For urgent child-safety or medical concerns, contact the school directly or the appropriate emergency service. This automated reply cannot change attendance, fees, results, permissions or student records.",
  };
}
