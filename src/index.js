export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // Handle contact form POST
    if (url.pathname === '/api/contact' && request.method === 'POST') {
      return handleContact(request, env);
    }

    // Serve static files from public/
    return env.ASSETS.fetch(request);
  },
};

async function handleContact(request, env) {
  const resendApiKey = (env.RESEND_API_KEY || '').trim();
  const recipientEmail = (env.CONTACT_EMAIL || env.EMAIL_USER || '').trim();

  if (!resendApiKey || !recipientEmail) {
    return Response.json(
      { success: false, error: 'Server email configuration is missing.' },
      { status: 500 }
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ success: false, error: 'Invalid JSON body.' }, { status: 400 });
  }

  const { purpose, service, name, company, email, phone, message } = body;
  if (!purpose || !name || !email || !phone || !message) {
    return Response.json(
      { success: false, error: 'Please fill in all required fields.' },
      { status: 400 }
    );
  }

  const res = await fetch('https://api.resend.com/emails', {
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

  if (!res.ok) {
    console.error('Resend error:', await res.text());
    return Response.json(
      { success: false, error: 'Failed to send email. Please try again later.' },
      { status: 500 }
    );
  }

  return Response.json({ success: true }, { status: 200 });
}
