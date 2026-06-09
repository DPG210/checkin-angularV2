import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, from } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class StudentService {
  private readonly apiBase = 'https://tajamarcheckapi.azurewebsites.net';

  constructor(private http: HttpClient) {}

  // ==========================================
  // IP LOCAL DETECTION (WebRTC)
  // ==========================================
  detectarIpLocal(): Observable<string | null> {
    return from(this._getLocalIpPromise());
  }

  private _getLocalIpPromise(): Promise<string | null> {
    return new Promise((resolve) => {
      const pc = new RTCPeerConnection({ iceServers: [] });
      const ipsFound: string[] = [];
      let settled = false;

      const isPrivate = (ip: string) =>
        ip.startsWith('10.') ||
        ip.startsWith('192.168.') ||
        /^172[.](1[6-9]|2[0-9]|3[01])[.]/.test(ip);

      const settle = (ip: string | null) => {
        if (settled) return;
        settled = true;
        try { pc.close(); } catch (_) {}
        resolve(ip);
      };

      pc.onicecandidate = (e) => {
        if (!e.candidate) return;

        const addr: string = (e.candidate as any).address ?? '';
        const cand: string = e.candidate.candidate ?? '';

        if (addr.endsWith('.local') || cand.includes('.local')) return;

        // Use .address property first (modern API), fallback to string parse
        const ipv4Pattern = /^([0-9]{1,3}[.]){3}[0-9]{1,3}$/;
        const fallbackMatch = cand.match(/([0-9]{1,3}[.][0-9]{1,3}[.][0-9]{1,3}[.][0-9]{1,3})/);
        const ip = ipv4Pattern.test(addr) ? addr : (fallbackMatch ? fallbackMatch[1] : '');

        if (ip && !ip.startsWith('127.') && !ip.startsWith('0.')) {
          ipsFound.push(ip);
          if (isPrivate(ip)) settle(ip);
        }
      };

      pc.createDataChannel('');
      pc.createOffer()
        .then(o => pc.setLocalDescription(o))
        .catch(() => {});

      setTimeout(() => {
        const best = ipsFound.find(isPrivate) ?? ipsFound[0] ?? null;
        settle(best);
      }, 3000);
    });
  }

  getAbsences(studentId: number): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiBase}/api/attendance/absences/${studentId}`);
  }

  getLogs(studentId: number): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiBase}/api/attendance/logs/${studentId}`);
  }

  getExternalProfile(token: string): Observable<any> {
    return this.http.get<any>('https://apicharlasalumnostajamartesting.azurewebsites.net/api/Usuarios/Perfil', {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });
  }

  getRondaActual(): Observable<any> {
    return this.http.get<any>(`${this.apiBase}/api/attendance/ronda-actual`);
  }

  getRondas(): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiBase}/api/attendance/rondas`);
  }

  getAttendees(sessionId: string): Observable<any> {
    return this.http.get<any>(`${this.apiBase}/api/attendance/rondas/${sessionId}/asistentes`);
  }

  getFichajesPorSesion(sessionId: string): Observable<any> {
    return this.http.get<any>(`${this.apiBase}/api/attendance/fichajes/sesion/${sessionId}`);
  }

  detectarConexion(): Observable<any> {
    return this.http.get<any>(`${this.apiBase}/api/attendance/equipos/detectar-conexion`);
  }

  ficharAlumno(
    studentId: number,
    type: string,
    devHostname?: string,
    nombreUsuario?: string,
    clientIp?: string
  ): Observable<any> {
    return this.http.post<any>(`${this.apiBase}/api/attendance/fichar/alumno`, {
      studentId,
      nombreUsuario,
      type,
      devHostname,
      ...(clientIp ? { clientIp } : {})
    });
  }

  registrarAsistenciaManual(payload: { studentId: number; sessionId: string; type?: string; minutes?: number; text?: string; nombreUsuario?: string }): Observable<any> {
    return this.http.post<any>(`${this.apiBase}/api/admin/asistencia-manual`, payload);
  }

  getDiario(date?: string): Observable<any> {
    const url = date ? `${this.apiBase}/api/attendance/diario?date=${date}` : `${this.apiBase}/api/attendance/diario`;
    return this.http.get<any>(url);
  }

  clearDiario(studentId: number, date?: string): Observable<any> {
    const url = date ? `${this.apiBase}/api/attendance/diario/${studentId}?date=${date}` : `${this.apiBase}/api/attendance/diario/${studentId}`;
    return this.http.delete<any>(url);
  }

  justificarFalta(absenceId: number, text: string): Observable<any> {
    return this.http.post<any>(`${this.apiBase}/api/attendance/absences/${absenceId}/justify`, {
      justificacion: text
    });
  }

  justificarFaltaTeacher(absenceId: number, text: string): Observable<any> {
    return this.http.post<any>(`${this.apiBase}/api/attendance/absences/${absenceId}/justify-teacher`, {
      justificacion: text
    });
  }

  revisarJustificacion(absenceId: number, aceptar: boolean): Observable<any> {
    return this.http.post<any>(`${this.apiBase}/api/attendance/absences/${absenceId}/review-justification`, {
      aceptar: aceptar
    });
  }
}
