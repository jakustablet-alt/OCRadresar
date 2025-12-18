import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { syncToGoogle } from '@/lib/google';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { name, email, phone, company, notes } = body;

    let contact = await prisma.contact.create({
      data: {
        name,
        email,
        phone,
        company,
        notes,
      },
    });

    // Sync to Google
    const googleId = await syncToGoogle({ name, email: email || '', phone: phone || '', company: company || '' });
    
    if (googleId) {
      contact = await prisma.contact.update({
        where: { id: contact.id },
        data: { googleId },
      });
    }

    return NextResponse.json(contact);
  } catch (error) {
    console.error('Error creating contact:', error);
    return NextResponse.json(
      { error: 'Error creating contact' },
      { status: 500 }
    );
  }
}

export async function GET() {
  try {
    const contacts = await prisma.contact.findMany({
      orderBy: { createdAt: 'desc' },
    });
    return NextResponse.json(contacts);
  } catch (error) {
    return NextResponse.json(
      { error: 'Error fetching contacts' },
      { status: 500 }
    );
  }
}
