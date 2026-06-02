import transporter from "../config/mail.js";

const sendEmail = async ({ to, subject, html, text }) => {
  return transporter.sendMail({
    from: process.env.SMTP_FROM,
    to,
    subject,
    html,
    text,
  });
};

export default sendEmail;
