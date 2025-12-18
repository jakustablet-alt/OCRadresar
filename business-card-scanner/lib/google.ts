import { google } from 'googleapis';

const SCOPES = ['https://www.googleapis.com/auth/contacts'];

export async function syncToGoogle(contactData: {
  name: string;
  email: string;
  phone: string;
  company: string;
}) {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const refreshToken = process.env.GOOGLE_REFRESH_TOKEN;

  if (!clientId || !clientSecret || !refreshToken) {
    console.warn('⚠️ Google Sync skipped: Missing credentials (GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REFRESH_TOKEN)');
    return null;
  }

  try {
    const oAuth2Client = new google.auth.OAuth2(clientId, clientSecret);
    oAuth2Client.setCredentials({ refresh_token: refreshToken });

    const people = google.people({ version: 'v1', auth: oAuth2Client });

    const response = await people.people.createContact({
      requestBody: {
        names: [{ givenName: contactData.name }],
        emailAddresses: contactData.email ? [{ value: contactData.email }] : [],
        phoneNumbers: contactData.phone ? [{ value: contactData.phone }] : [],
        organizations: contactData.company ? [{ name: contactData.company }] : [],
      },
    });

    console.log('✅ Google Contact created:', response.data.resourceName);
    return response.data.resourceName;
  } catch (error) {
    console.error('❌ Google Sync failed:', error);
    return null;
  }
}
