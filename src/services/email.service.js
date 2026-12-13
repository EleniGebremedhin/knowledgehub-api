const crypto = require("node:crypto");
const { Resend } = require("resend");
const prisma = require("../config/prisma");
const env = require("../config/env");

const resend = env.RESEND_API_KEY
  ? new Resend(env.RESEND_API_KEY)
  : null;

async function sendEmail({ to, subject, text, html }) {
  if (!resend || !env.RESEND_FROM) {
    console.warn("Email not sent: Resend configuration is missing");
    return false;
  }

  try {
    const { data, error } = await resend.emails.send({
      from: env.RESEND_FROM,
      to,
      subject,
      text,
      html
    });

    if (error) {
      console.error("Email delivery failed:", error.message);
      return false;
    }

    console.log("Email sent successfully:", data.id);
    return true;
  } catch (error) {
    console.error("Email delivery failed:", error.message);
    return false;
  }
}

async function sendVerificationForUser(user) {
  const rawToken = crypto.randomBytes(32).toString("hex");

  const tokenHash = crypto
    .createHash("sha256")
    .update(rawToken)
    .digest("hex");

  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

  await prisma.emailVerification.create({
    data: {
      userId: user.id,
      token: tokenHash,
      expiresAt
    }
  });

  const link = `${env.EMAIL_VERIFICATION_URL}?token=${encodeURIComponent(rawToken)}`;

  return sendEmail({
    to: user.email,
    subject: "Verify your KnowledgeHub email",
    text: `Verify your email address: ${link}`,
    html: `<p>Verify your email address:</p><p><a href="${link}">Verify email</a></p>`
  });
}

async function notifyQuestionOwner(question, answer) {
  if (question.author.id === answer.author.id) return false;

  return sendEmail({
    to: question.author.email,
    subject: "New answer to your KnowledgeHub question",
    text: `${answer.author.name} answered your question "${question.title}".`
  });
}

async function notifyAnswerAccepted(answer) {
  return sendEmail({
    to: answer.author.email,
    subject: "Your KnowledgeHub answer was accepted",
    text: `Your answer to "${answer.question.title}" was accepted.`
  });
}

module.exports = {
  sendEmail,
  sendVerificationForUser,
  notifyQuestionOwner,
  notifyAnswerAccepted
};