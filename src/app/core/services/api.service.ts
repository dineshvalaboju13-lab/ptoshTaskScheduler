import { Injectable } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class ApiService {
  base = 'http://localhost:3333';

  async createAppointment(rule: any) {
    const res = await fetch(`${this.base}/appointments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      mode: 'cors',
      body: JSON.stringify(rule),
    });
    return res.json();
  }

  async listAppointments() {
    const res = await fetch(`${this.base}/appointments`, { mode: 'cors' });
    return res.json();
  }

  async getSlots(id: string) {
    const res = await fetch(`${this.base}/appointments/${id}/slots`, { mode: 'cors' });
    return res.json();
  }

  async deleteAppointment(id: string) {
    const res = await fetch(`${this.base}/appointments/${id}`, { method: 'DELETE', mode: 'cors' });
    if (res.status === 204) return null;
    try {
      return await res.json();
    } catch (e) {
      return null;
    }
  }

  // admin helpers
  async exportAppointments(apiKey?: string) {
    const url = `${this.base}/appointments/export` + (apiKey ? `?api_key=${encodeURIComponent(apiKey)}` : '');
    const res = await fetch(url, { headers: apiKey ? { 'x-api-key': apiKey } : undefined });
    const text = await res.text();
    return text;
  }

  async clearAppointments(apiKey?: string) {
    const res = await fetch(`${this.base}/appointments`, { method: 'DELETE', headers: apiKey ? { 'x-api-key': apiKey } : undefined });
    return res.status === 204;
  }
}
