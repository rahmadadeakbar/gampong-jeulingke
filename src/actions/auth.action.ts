"use server";

import { AuthRepository } from "@/data/repository/auth-repository";
import { ProfileRepository } from "@/data/repository/profile-repository";

export async function getProfileRoleAction(userId: string) {
  try {
    const profile = await ProfileRepository.getProfileByUserId(userId);
    if (!profile) return { success: false, error: 'Profile not found' };
    return { success: true, role: profile.role };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

import { AuthService } from "@/data/services/auth.service";

export async function loginAction(email: string, password: string) {
  try {
    const data = await AuthService.login(email, password);
    return { success: true, data: JSON.parse(JSON.stringify(data)) };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function logoutAction() {
  try {
    await AuthService.logout();
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function getSessionAction() {
  try {
    const { session } = await AuthService.getCurrentSession();
    return { success: true, session: JSON.parse(JSON.stringify(session)) };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function getUserAction() {
  try {
    const { user } = await AuthService.getCurrentUser();
    return { success: true, user: JSON.parse(JSON.stringify(user)) };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function getCurrentProfileAction() {
  try {
    const profile = await AuthService.getCurrentProfile();
    return { success: true, profile: JSON.parse(JSON.stringify(profile)) };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}
