
const db = require("./db");

const scenarios = [
    {
        title: "University Mailbox Termination",
        sender: "University IT Services <mail-admin@campus-example.invalid>",
        subject: "Action Required: Mailbox Termination Request",
        message: `Dear Student,

Our records indicate that a request has been submitted to deactivate your university email account.

The deactivation process is currently pending. If you did not submit this request, please review it immediately to prevent interruption to your university email services.

[SIMULATED LINK: Keep My Mailbox Active]

If no action is taken, your mailbox may become unavailable.

Regards,
University IT Services`,
        explanation: "This message creates fear by suggesting that the university email account will be deactivated. Check whether the request is genuine through the official university IT department. Unexpected account-management links should not be trusted.",
        difficulty: "beginner",
        is_active: 1
    },
    {
        title: "Examination Timetable Update",
        sender: "Examination Cell <exams@campus-example.invalid>",
        subject: "Revised Examination Timetable – Immediate Review",
        message: `Dear Students,

The examination timetable has been revised following an administrative update.

Students are requested to review the updated schedule before making further examination arrangements.

[SIMULATED LINK: View Revised Examination Timetable]

Please verify this notification with the official university examination portal before relying on the information.

Examination Cell`,
        explanation: "Students naturally expect examination-related announcements. Attackers exploit this expectation. Verify timetable changes through the university's official website or examination department rather than an unexpected email link.",
        difficulty: "beginner",
        is_active: 1
    },
    {
        title: "Internship Selection Notification",
        sender: "Campus Recruitment Team <careers@placement-example.invalid>",
        subject: "Congratulations! Internship Shortlisting Notification",
        message: `Dear Candidate,

Your profile has been shortlisted for the next stage of our internship selection process.

To confirm your participation, review the selection details and complete the candidate confirmation process.

[SIMULATED LINK: Review Internship Selection]

Please complete the confirmation process within the stated selection period.

Regards,
Campus Recruitment Team`,
        explanation: "The message uses an attractive internship opportunity to encourage quick action. Unexpected selection notifications should be verified with the placement department. Check whether you actually applied and whether the sender belongs to the organization.",
        difficulty: "beginner",
        is_active: 1
    },
    {
        title: "Student Fee Payment Reminder",
        sender: "University Accounts Department <accounts@campus-example.invalid>",
        subject: "Pending Semester Fee – Payment Reminder",
        message: `Dear Student,

According to the available account records, your semester fee payment is still marked as pending.

Please review your payment status to avoid any issues with your academic account.

[SIMULATED LINK: Review Fee Payment Status]

If you have already completed the payment, please disregard this reminder after confirming the transaction through the official student portal.

Accounts Department`,
        explanation: "The email uses financial pressure and a possible academic consequence to encourage action. Check the fee status through the official student portal. Never make payments through an unexpected payment link.",
        difficulty: "intermediate",
        is_active: 1
    },
    {
        title: "Password Expiry Notification",
        sender: "Microsoft 365 Account Support <notification@m365-example.invalid>",
        subject: "Last Reminder: Your Email Password Expires Today",
        message: `Hello,

Your organizational email password is scheduled to expire today.

To avoid interruption to your email services, please review your account status.

[SIMULATED LINK: Verify Mailbox]

If you have already updated your password, no further action is required.

IT Account Support`,
        explanation: "This resembles documented mailbox-expiry phishing campaigns. The urgent deadline pressures recipients into clicking a sign-in link. Access the service directly through its known official website instead.",
        difficulty: "intermediate",
        is_active: 1
    },
    {
        title: "Fake IT Helpdesk Support Request",
        sender: "IT Helpdesk <support@campus-example.invalid>",
        subject: "IT Support: Account Verification Required",
        message: `Dear User,

Our support team has identified an account synchronization issue affecting a number of university users.

Please confirm that your account is active so that the support team can complete the verification process.

[SIMULATED LINK: Confirm Account Status]

If you did not report an issue, contact the university IT helpdesk using its official contact information.

IT Helpdesk`,
        explanation: "Attackers may impersonate IT support to make account verification requests seem routine. Do not provide passwords, OTPs, or remote access to someone who contacts you unexpectedly. Verify the request independently.",
        difficulty: "intermediate",
        is_active: 1
    },
    {
        title: "Suspicious Document Attachment",
        sender: "Academic Administration <documents@campus-example.invalid>",
        subject: "Important: Updated Code of Conduct Document",
        message: `Dear Student,

An updated copy of the student code of conduct is available for review.

The document contains information about revised academic guidelines and student responsibilities.

Attachment: Updated_Student_Code_of_Conduct.pdf

The document is marked for review by all students.

If you were not expecting this document, verify the announcement through the official university website before opening the attachment.

Academic Administration`,
        explanation: "Phishing campaigns often use PDF or document attachments as lures. The subject may appear relevant, but unexpected attachments should be verified with the supposed sender before opening them.",
        difficulty: "intermediate",
        is_active: 1
    },
    {
        title: "Fake Shared Document Notification",
        sender: "SharePoint Document Services <no-reply@sharepoint-example.invalid>",
        subject: "A document has been shared with you",
        message: `Hello,

A document has been shared with you for review.

Document: Student and Staff Assessment Notification

Shared by: Academic Review Team

Message: Please review the attached assessment information at your earliest convenience.

[SIMULATED LINK: Open Shared Document]

This notification should be verified if you were not expecting a document from this sender.

SharePoint Document Services`,
        explanation: "This scenario is based on documented phishing campaigns abusing OneDrive and SharePoint sharing notifications. Even legitimate file-sharing services can be abused through compromised accounts. Check whether the sender and document are expected, and inspect the actual destination before proceeding.",
        difficulty: "advanced",
        is_active: 1
    },
    {
        title: "Urgent MFA Verification Request",
        sender: "Account Security Team <security@mfa-example.invalid>",
        subject: "Security Alert: Complete MFA Verification",
        message: `Hello,

A security verification request is pending for your account.

To maintain uninterrupted access, please review the authentication status of your account.

[SIMULATED LINK: Review Authentication Status]

Never share an authentication code or approve a sign-in request that you did not initiate.

Account Security Team`,
        explanation: "Attackers may use fake security alerts or repeated authentication requests to obtain MFA approval. Never share OTPs or approve unexpected sign-in prompts. Check your account through the official service.",
        difficulty: "advanced",
        is_active: 1
    },
    {
        title: "Account Recovery Request",
        sender: "University Account Security <recovery@campus-example.invalid>",
        subject: "Unusual Account Recovery Activity Detected",
        message: `Dear User,

A request to recover access to your university account has been received.

If you initiated this request, you may continue through the official account recovery process.

If you did not initiate it, please review the account security notification.

[SIMULATED LINK: Review Recovery Activity]

Do not share your password or verification codes with anyone.

University Account Security`,
        explanation: "Fake account recovery notifications exploit fear that someone else is accessing an account. Do not use an unexpected recovery link. Visit the official account security page independently and review recent activity.",
        difficulty: "advanced",
        is_active: 1
    }
];

const insertScenario = db.prepare(`
    INSERT INTO scenarios (
        title, sender, subject, message,
        explanation, difficulty, is_active
    )
    VALUES (
        @title, @sender, @subject, @message,
        @explanation, @difficulty, @is_active
    )
`);

const seedScenarios = db.transaction(() => {
    const existing = db.prepare(
        "SELECT COUNT(*) AS count FROM scenarios"
    ).get();

    if (existing.count > 0) {
        throw new Error(
            `Seeding cancelled: ${existing.count} scenarios already exist.`
        );
    }

    for (const scenario of scenarios) {
        insertScenario.run(scenario);
    }
});

try {
    seedScenarios();

    console.log("\nPhishy scenarios seeded successfully!");
    console.log(`Total scenarios inserted: ${scenarios.length}`);

    console.table(
        db.prepare(`
            SELECT id, title, difficulty, is_active
            FROM scenarios
            ORDER BY id
        `).all()
    );

} catch (error) {
    console.error("\nScenario seeding failed:", error.message);
    process.exitCode = 1;

} finally {
    db.close();
}
