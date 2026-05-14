"use server";

import { prisma } from "@/lib/prisma";
import { registerSchema, loginSchema } from "@/lib/schemas";
import bcrypt from "bcryptjs";
import { signIn, signOut } from "@/lib/auth";
import { AuthError } from "next-auth";

type ActionState = {
  success: boolean;
  errors?: Record<string, string[]>;
  message?: string;
};

export async function register(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const raw = {
    fullName: formData.get("fullName"),
    email: formData.get("email"),
    password: formData.get("password"),
  };

  const parsed = registerSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      success: false,
      errors: parsed.error.flatten().fieldErrors as Record<string, string[]>,
    };
  }

  const { fullName, email, password } = parsed.data;
  const normalizedEmail = email.toLowerCase();

  const existing = await prisma.user.findUnique({
    where: { email: normalizedEmail },
  });
  if (existing) {
    return {
      success: false,
      errors: { email: ["Email already in use"] },
    };
  }

  const passwordHash = await bcrypt.hash(password, 10);
  await prisma.user.create({
    data: {
      email: normalizedEmail,
      fullName,
      passwordHash,
      role: "SUBMITTER",
    },
  });

  await signIn("credentials", {
    email: normalizedEmail,
    password,
    redirectTo: "/ideas",
  });

  return { success: true };
}

export async function login(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const raw = {
    email: formData.get("email"),
    password: formData.get("password"),
  };

  const parsed = loginSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      success: false,
      errors: parsed.error.flatten().fieldErrors as Record<string, string[]>,
    };
  }

  try {
    await signIn("credentials", {
      email: parsed.data.email,
      password: parsed.data.password,
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return {
        success: false,
        errors: { credentials: ["Invalid email or password"] },
      };
    }
    throw error;
  }

  return { success: true };
}

export async function logout() {
  await signOut({ redirectTo: "/login" });
}
