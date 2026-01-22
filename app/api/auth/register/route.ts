// app/api/auth/register/routes.ts
import { NextRequest, NextResponse } from 'next/server';
import pool from '@/lib/db';
import { hashPassword, generateToken } from '@/lib/auth';

export async function POST(req: NextRequest) {
  try {
    const { studentNumber, email, password, fullName } = await req.json();

    // Validation
    if (!studentNumber || !email || !password || !fullName) {
      return NextResponse.json(
        { error: 'All fields are required' },
        { status: 400 }
      );
    }

    // Check if user exists
    const existingUser = await pool.query(
      'SELECT * FROM users WHERE student_number = $1 OR email = $2',
      [studentNumber, email]
    );

    if (existingUser.rows.length > 0) {
      return NextResponse.json(
        { error: 'Student number or email already exists' },
        { status: 400 }
      );
    }

    // Hash password
    const passwordHash = await hashPassword(password);

    // Insert user
    const result = await pool.query(
      'INSERT INTO users (student_number, email, password_hash, full_name) VALUES ($1, $2, $3, $4) RETURNING id, student_number, email, full_name',
      [studentNumber, email, passwordHash, fullName]
    );

    const user = result.rows[0];
    const token = generateToken(user.id, user.student_number);

    const response = NextResponse.json({
      message: 'Registration successful',
      user: {
        id: user.id,
        studentNumber: user.student_number,
        email: user.email,
        fullName: user.full_name
      }
    }, { status: 201 });

    response.cookies.set('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7 // 7 days
    });

    return response;
  } catch (error) {
    console.error('Registration error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}