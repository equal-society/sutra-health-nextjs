import { supabase, requireSupabase } from "../lib/supabase.js";

// GET /api/appointments
export async function listAppointments(_req, res, next) {
  try {
    if (!requireSupabase(res)) return;

    const { data, error } = await supabase
      .from("appointments")
      .select("id, appointment_date, appointment_time, status")
      .order("appointment_date", { ascending: true })
      .order("appointment_time", { ascending: true });

    if (error) throw error;
    res.json({ success: true, appointments: data ?? [] });
  } catch (err) {
    next(err);
  }
}

// POST /api/appointments
// Starter example: validate + insert. Move/extend your existing booking logic here
// (availability checks, EmailJS, rate limiting) as you migrate off Next route handlers.
export async function createAppointment(req, res, next) {
  try {
    if (!requireSupabase(res)) return;

    const { name, email, phone, gender, age, date, time } = req.body ?? {};
    if (!name || !email || !phone || !date || !time) {
      return res.status(400).json({
        success: false,
        error: "name, email, phone, date, and time are required.",
      });
    }

    const meetingUrl = `https://meet.jit.si/sutra-health-${crypto.randomUUID()}`;

    const { data, error } = await supabase
      .from("appointments")
      .insert({
        patient_name: String(name).trim(),
        patient_email: String(email).trim(),
        patient_phone: String(phone).trim(),
        patient_age: Number(age),
        patient_gender: String(gender ?? "").trim(),
        appointment_date: String(date).trim(),
        appointment_time: String(time).trim(),
        status: "confirmed",
        meeting_url: meetingUrl,
      })
      .select()
      .single();

    if (error) throw error;
    res.status(201).json({ success: true, appointment: data });
  } catch (err) {
    next(err);
  }
}
