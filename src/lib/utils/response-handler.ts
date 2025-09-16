import { NextResponse } from 'next/server';
import { AppError } from './app-errors';

interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
  errors?: unknown;
}

export function handleApiResponse<T>(data: T, status: number = 200, message?: string): NextResponse<ApiResponse<T>> {
  return NextResponse.json({
    success: true,
    data,
    message,
  }, { status });
}

export function handleApiError(error: unknown): NextResponse<ApiResponse<unknown>> {
  if (error instanceof AppError) {
    return NextResponse.json({
      success: false,
      message: error.message,
      errors: error.data,
    }, { status: error.statusCode });
  } else if (error instanceof Error) {
    console.error("Unhandled server error:", error); // Log unexpected errors
    return NextResponse.json({
      success: false,
      message: "An unexpected error occurred.",
      errors: process.env.NODE_ENV === 'development' ? error.message : undefined, // Include message in dev
    }, { status: 500 });
  } else {
    console.error("Unknown error type:", error);
    return NextResponse.json({
      success: false,
      message: "An unknown error occurred.",
    }, { status: 500 });
  }
}