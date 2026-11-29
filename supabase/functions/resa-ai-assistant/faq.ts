export type ResaChatMessage = { role: "user" | "assistant"; content: string };
export type PublicSchoolKnowledge = {
  name?: string; motto?: string; address?: string; phone?: string;
  email?: string; whatsappPhone?: string; admissionsPhone?: string; academicSession?: string; website?: string;
};

export function localFaqAnswer(messages: ResaChatMessage[], school: PublicSchoolKnowledge = {}): string {
  const question = messages.filter((message) => message.role === "user").at(-1)?.content
    .toLowerCase().replace(/\s+/g, " ").trim() ?? "";

  if (/^(hi|hello|good morning|good afternoon|good evening|greetings)\b/.test(question)) {
    return "Hello! Welcome to Rhema Exploits Science Academy International (RESA). I can help with general school information and portal guidance. What would you like to know?";
  }
  if (/(admission|apply|application|admission form|form number)/.test(question) && !/(phone|contact|address|email|whatsapp)/.test(question)) {
    return "For admission, open the Admissions section on the official RESA website and follow the current application instructions. A form number is issued only after the admission-form payment has been successfully verified; an enquiry alone does not issue a form number. Please use the fee and availability displayed by the official school checkout or confirm them with the school office. Do not send bank details, card information or passwords in chat.";
  }
  if (/(fee|fees|tuition|school fee|how much|price|cost)/.test(question)) {
    return "I cannot confirm a current RESA fee from this public help service. Please check the official fee information in the RESA portal or contact the school Finance Office. Do not pay into an account or use payment instructions that have not been confirmed by the school.";
  }
  if (/(pay|payment|paystack|receipt|transaction)/.test(question)) {
    return "Use only the payment option shown inside the official RESA website or portal. Keep your provider reference and receipt. A payment is treated as successful only after the server verifies it; a screenshot or enquiry is not proof of payment. If a verified payment is not reflected, contact the school Finance Office with the transaction reference—never share your card PIN, password or one-time code.";
  }
  if (/(enrol|enroll|class placement|assign.*class|place.*student)/.test(question)) {
    return "An authorised administrator should first review and approve the admission application and confirm the learner's existing student record. Then open Class Enrolments, select the learner, current academic session and correct class, save, and verify the placement. Do not create a duplicate student record to work around a linking problem. Open the portal: /portal-options.";
  }
  if (/(id card|identity card|student card|passport photo|print.*card)/.test(question)) {
    return "An administrator can open Student ID Cards, find the correct learner, verify the name, admission number and class, upload or confirm the approved photograph, preview the card and then print it. Students can view their own card from My ID Card after approval. Open the portal: /portal-options.";
  }
  if (/(create|publish|set up|prepare).*(cbt|online exam|examination)|cbt.*(teacher|create|publish)/.test(question)) {
    return "An authorised teacher or administrator should open Examinations, create the exam with the correct subject, instructions, duration and availability window, add and review questions and marks, select the intended class and session, and publish only after checking. Students use Student CBT to take an exam published for their class. Open the portal: /portal-options.";
  }
  if (/(assignment|homework|classwork|practical task|submit.*work)/.test(question)) {
    return "Teachers can create and publish assignments or practical tasks from the Teacher Dashboard for classes and subjects assigned to them. Students open Student Assignments, read the instructions, attach the requested work or evidence and submit. Teachers then review submissions and provide feedback. Practical evidence is visible only to the submitting student, assigned teacher and authorised school administrators. Open the portal: /portal-options.";
  }
  if (/(check|view|see|download).*(result|report card)|result.*(parent|student|check|view)/.test(question)) {
    return "To view a released result, sign in with the correct student or linked parent account. Students can open My Results; parents can open the Parent Dashboard and select the linked learner. Results appear only after the school has published them. If a result is missing, contact the school office rather than using another learner's account. Open the portal sign-in page: /portal-options.";
  }
  if (/(mark|take|record|submit).*(attendance)|attendance.*(teacher|class|mark|record)/.test(question)) {
    return "Authorised teachers should sign in and open Form Teacher & Attendance for their assigned class and current academic session. Other authorised attendance staff should use the Attendance workspace available to their role. Check the date and class before saving, then verify the register. Teachers can only access records covered by their active assignments. Open the portal: /portal-options.";
  }
  if (/(assign|invite).*(teacher|staff)|teacher.*(class|subject|assign)/.test(question)) {
    return "An authorised administrator can invite staff from Staff Invitations, verify the person's identity and role, then use Teaching Assignments to assign only the approved classes, subjects and academic session. A formal duty appointment does not automatically grant extra portal permissions. Open the portal sign-in page: /portal-options.";
  }
  if (/(parent|guardian).*(link|connect|register)|link.*(child|student)/.test(question)) {
    return "An authorised administrator should verify the adult's identity and relationship, locate the correct parent/guardian and learner records, and create the approved parent-to-student portal link in Parent Management. Parents should then sign in with their own account and confirm that only their linked learner appears. Open the portal: /portal-options.";
  }
  if (/(upload|share).*(file|photo|picture|document)|resa drive/.test(question)) {
    return "Authorised members can open RESA Drive from School Services. Select the intended folder and file, review the visibility setting (new uploads default to Administrators only), then press Upload and wait for confirmation. Use Preview or Download to verify the saved file. Do not share sensitive learner records with people who are not authorised. Open the portal: /portal-options.";
  }
  if (/(where|find|open|navigate).*(page|menu|section|portal|admission|fees|calendar|contact)/.test(question)) {
    return "The public school website contains Home, About, Academics, Admissions, Practical Skills, Innovation & Technology, Activities, Wisdom & Inspiration and Contact information. For protected services, open Portal Options and sign in using your own school account. The exact menu items shown depend on your active role and permissions. You can also use the Portal Navigation Guide from inside the portal: /portal-navigation-guide.";
  }
  if (/(login|log in|sign in|password|portal|dashboard|account)/.test(question)) {
    return "To access the portal, open the official RESA website and choose the sign-in option for your account. Use the account invitation or password-reset process if you have not activated your account or cannot sign in. Students, parents and staff should use their own assigned accounts. Never share a password or one-time code with anyone.";
  }
  if (/(calendar|holiday|resumption|resume|school day|opening date|closing date|timetable)/.test(question)) {
    return "RESA's school calendar and timetable are controlled by the school administration. Please check the latest notice on the official website or your signed-in dashboard. I cannot confirm an unannounced holiday, resumption date or timetable change.";
  }
  if (/(contact|address|location|where.*school|phone|email|customer care|customer-care|whatsapp|website|web address|site link)/.test(question)) {
    const details = [
      school.address ? "Address: " + school.address : "",
      school.phone ? "Main phone: " + school.phone : "",
      school.admissionsPhone ? "Admissions: " + school.admissionsPhone : "",
      school.whatsappPhone ? "WhatsApp: " + school.whatsappPhone : "",
      school.email ? "Email: " + school.email : "",
      school.website ? "Official website: " + school.website : "",
    ].filter(Boolean);
    return "RESA is " + (school.name || "Rhema Exploits Science Academy International") + " in Benin City, Nigeria. " +
      (details.length ? details.join(" | ") : "Please use the official Contact page for verified contact details.") +
      " Do not send passwords, one-time codes, card PINs or private student records in chat.";
  }
  if (/(result|exam|examination|cbt|score|attendance|assignment|student record|my child)/.test(question)) {
    return "For results, CBT, attendance, assignments or any individual learner record, please sign in to the appropriate RESA account. This public help service cannot access or disclose private student records. If something looks incorrect, contact an authorised school administrator.";
  }
  if (/(teacher|staff|appointment|admin|administrator|principal|proprietor)/.test(question)) {
    return "For staff appointments, administrator access or official school decisions, please contact the school administration through the official RESA website. This assistant cannot confirm appointments, grant access or change account permissions.";
  }
  if (/(what is resa|what does resa stand for|about resa|about the school|tell me about (the )?school|who are you)/.test(question)) {
    const facts = [school.motto ? "Motto: " + school.motto : "", school.academicSession ? "Configured academic session: " + school.academicSession : ""].filter(Boolean);
    return "RESA is " + (school.name || "Rhema Exploits Science Academy International") + ", a school in Benin City, Nigeria. " +
      (facts.length ? facts.join(". ") + ". " : "Its motto is “Passion • Skills • Excellent Spirit”. ") +
      "The school’s identity brings together academic learning, science, practical skills and the development of an excellent spirit. I can explain the school's website, portal features, admissions process and school procedures using approved information.";
  }
  if (/(what can you do|how can you help|your capabilities|your abilities|what are your features)/.test(question)) {
    return "I am Ask RESA, the public and school-facing assistant. In local mode I can answer verified school FAQs, explain admissions and payment-safety steps, guide portal navigation, and direct visitors to the school team. The RESA AI platform is being expanded for lesson support, task planning and administrator content drafts under JETAB TECH Engine Room controls. I cannot access private student records or perform school transactions in this local mode.";
  }
  if (/(motto|mission|name of the school|school name|academic session|school year)/.test(question)) {
    const facts = [school.name || "Rhema Exploits Science Academy International", school.motto ? "Motto: " + school.motto : "Motto: Passion • Skills • Excellent Spirit", school.academicSession ? "Configured academic session: " + school.academicSession : ""].filter(Boolean);
    return facts.join(". ") + ". Please confirm term dates and school calendar changes through the latest official school notice.";
  }
  return "I can provide basic RESA website, admissions, payment-safety and portal-navigation guidance, but the free local help service is not connected to a live AI provider right now. For a question outside those topics, please use Ask RESA to contact the school team or speak with an authorised administrator. I will not guess fees, dates, policies or private account information.";
}

export function shouldUseExternalAiProvider(apiKey: string, enabled: string | undefined): boolean {
  return Boolean(apiKey.trim()) && enabled === "true";
}
