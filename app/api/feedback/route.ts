import { NextRequest, NextResponse } from 'next/server';
import pool from '@/lib/db';
import { verifyToken } from '@/lib/auth';

export async function POST(req: NextRequest) {
  try {
    const token = req.cookies.get('token')?.value;
    
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const decoded = verifyToken(token);
    if (!decoded) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
    }

    const { serviceType, rating, comments } = await req.json();

    if (!serviceType || !rating) {
      return NextResponse.json(
        { error: 'Service type and rating are required' },
        { status: 400 }
      );
    }

    if (rating < 1 || rating > 5) {
      return NextResponse.json(
        { error: 'Rating must be between 1 and 5' },
        { status: 400 }
      );
    }

    const result = await pool.query(
      'INSERT INTO feedback (user_id, service_type, rating, comments) VALUES ($1, $2, $3, $4) RETURNING *',
      [decoded.userId, serviceType, rating, comments || '']
    );

    return NextResponse.json({
      message: 'Feedback submitted successfully',
      feedback: result.rows[0]
    }, { status: 201 });
  } catch (error) {
    console.error('Error submitting feedback:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}