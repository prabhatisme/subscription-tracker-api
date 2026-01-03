import dayjs from 'dayjs'
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { serve } = require("@upstash/workflow/express");
import Subscription from '../models/subscription.model.js';
import { sendReminderEmail } from '../utils/send-email.js'

const REMINDERS = [7, 5, 2, 1]

export const sendReminders = serve(async (context) => {
  console.log('Workflow started for subscription reminder');
  const { subscriptionId } = context.requestPayload;
  console.log(`Processing subscription ID: ${subscriptionId}`);

  const subscription = await fetchSubscription(context, subscriptionId);

  if (!subscription) {
    console.log(`Subscription ${subscriptionId} not found`);
    return;
  }

  if (subscription.status !== 'active') {
    console.log(`Subscription ${subscriptionId} is not active (status: ${subscription.status})`);
    return;
  }

  const renewalDate = dayjs(subscription.renewalDate);
  console.log(`Subscription renewal date: ${renewalDate.format('YYYY-MM-DD')}`);

  if (renewalDate.isBefore(dayjs())) {
    console.log(`Renewal date has passed for subscription ${subscriptionId}. Stopping workflow.`);
    return;
  }

  for (const daysBefore of REMINDERS) {
    const reminderDate = renewalDate.subtract(daysBefore, 'day');

    if (reminderDate.isAfter(dayjs())) {
      await sleepUntilReminder(context, `Reminder ${daysBefore} days before`, reminderDate);
    }

    // Modified to also trigger if reminder date is today or in the past (for testing)
    if (dayjs().isSame(reminderDate, 'day') || dayjs().isAfter(reminderDate)) {
      await triggerReminder(context, `${daysBefore} days before reminder`, subscription);
    }
  }
});

const fetchSubscription = async (context, subscriptionId) => {
  return await context.run('get subscription', async () => {
    return Subscription.findById(subscriptionId).populate('user', 'name email');
  })
}

const sleepUntilReminder = async (context, label, date) => {
  console.log(`Sleeping until ${label} reminder at ${date}`);
  await context.sleepUntil(label, date.toDate());
}

const triggerReminder = async (context, label, subscription) => {
  return await context.run(label, async () => {
    console.log(`Triggering ${label} reminder for subscription ${subscription._id}`);
    console.log(`Sending email to: ${subscription.user.email}`);

    try {
      await sendReminderEmail({
        to: subscription.user.email,
        type: label,
        subscription,
      });
      console.log(`Successfully triggered ${label} reminder`);
    } catch (error) {
      console.error(`Failed to send ${label} reminder:`, error);
      throw error;
    }
  })
}