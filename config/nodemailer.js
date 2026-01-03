import nodemailer from 'nodemailer';

import { EMAIL_PASSWORD, EMAIL_ACCOUNT } from './env.js'

export const accountEmail = EMAIL_ACCOUNT;

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: accountEmail,
    pass: EMAIL_PASSWORD
  }
})

transporter.verify()
  .then(() => console.log('Mailer connection verified'))
  .catch((error) => console.log('Mailer connection failed:', error));



transporter.sendMail({}, (error, result) => {
  if (error) return console.error(error);
  return console.log(result);
});

export default transporter;