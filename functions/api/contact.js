export async function onRequestPost(context) {
  const { request, env } = context;

  const resendApiKey = (env.RESEND_API_KEY || '').trim();
  const recipientEmail = (env.CONTACT_EMAIL || env.EMAIL_USER || '').trim();

  if (!resendApiKey) {
    console.error('Missing RESEND_API_KEY environment variable');
    return Response.json(
      { success: false, error: 'Server email API key is missing.' },
      { status: 500 }
    );
  }

  if (!recipientEmail) {
    console.error('Missing CONTACT_EMAIL environment variable');
    return Response.json(
      { success: false, error: 'Server email configuration is missing.' },
      { status: 500 }
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json(
      { success: false, error: 'Invalid JSON request body.' },
      { status: 400 }
    );
  }

  const { purpose, service, name, company, email, phone, message } = body;

  if (!purpose || !name || !email || !phone || !message) {
    return Response.json(
      { success: false, error: 'Please fill in all required fields.' },
      { status: 400 }
    );
  }

  try {
    // 1. Email sent to your inbox (Reply-To goes directly to the visitor)
    const adminResponse = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: 'Krishi Prakriti Website <onboarding@resend.dev>',
        to: [recipientEmail],
        reply_to: email.trim(),
        subject: `[${purpose}] New Inquiry from ${name}`,
        text: [
          `Purpose: ${purpose}`,
          `Service: ${service || 'None'}`,
          `Name: ${name}`,
          `Company/Org: ${company || 'N/A'}`,
          `Email: ${email}`,
          `Phone: ${phone}`,
          ``,
          `Message:`,
          message,
        ].join('\n'),
      }),
    });

    if (!adminResponse.ok) {
      const adminError = await adminResponse.text();
      console.error('Resend error:', adminError);
      return Response.json(
        { success: false, error: 'Failed to send email. Please try again later.' },
        { status: 500 }
      );
    }

    /*
    // 2. Confirmation email to the visitor
    // NOTE: Uncomment this ONLY after you verify your own custom domain in Resend
    // and replace "onboarding@resend.dev" with your domain email (e.g., contact@krishiprakriti.com).
    // Resend's free test address (onboarding@resend.dev) can only send to your own account email.

    const userResponse = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: 'Krishi Prakriti <contact@yourdomain.com>',
        to: [email.trim()],
        subject: 'We received your inquiry - Krishi Prakriti',
        text: [
          `Hi ${name},`,
          ``,
          `Thank you for contacting Krishi Prakriti. We have received your inquiry regarding "${purpose}" and will get back to you shortly.`,
          ``,
          `Summary of your request:`,
          `Service: ${service || 'Not Applicable'}`,
          `Message: ${message}`,
          ``,
          `Best regards,`,
          `Team Krishi Prakriti`,
        ].join('\n'),
      }),
    });

    if (!userResponse.ok) {
      console.error('Confirmation email failed:', await userResponse.text());
    }
    */

    return Response.json({ success: true }, { status: 200 });
  } catch (error) {
    console.error('Email sending failed:', error);
    return Response.json(
      { success: false, error: 'Failed to send email. Please try again later.' },
      { status: 500 }
    );
  }
}
