"use client";

import { useState } from "react";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { NativeSelect } from "@/components/ui/native-select";
import { periodLabel } from "@/lib/period";
import { dayLabel, moveMonth } from "../model";
import type { CalendarCourse, CalendarSession } from "../types";
import { SessionDetail } from "./session-detail";

export function DayDetails({ day, sessions, onClose, onReturnFocus }: {
  day?: string;
  sessions: CalendarSession[];
  onClose: () => void;
  onReturnFocus: () => void;
}) {
  return (
    <Dialog open={!!day} onOpenChange={(open) => !open && onClose()}>
      {day && (
        <DialogContent title={dayLabel(day)} onCloseAutoFocus={(event) => {
          event.preventDefault();
          onReturnFocus();
        }}>
          {sessions.map((session) => (
            <SessionDetail key={session.id} event={session} administrative={false} />
          ))}
          <p className="calendar-day-note">Actividad sujeta a confirmación. Registrar tu interés no reserva un lugar.</p>
        </DialogContent>
      )}
    </Dialog>
  );
}

/** Basta con elegir el mes o el curso; el botón aparece cuando hay algo que buscar. */
export function SearchDialog({ month, courses, pending, onSearch }: {
  month: string;
  courses: CalendarCourse[];
  pending: boolean;
  onSearch: (month: string, course: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [period, setPeriod] = useState("");
  const [course, setCourse] = useState("");
  // El portal ofrece un mes a la vez; de ahí en adelante se pueden consultar los siguientes.
  const first = courses[0]?.month ?? month;
  const months = Array.from({ length: 12 }, (_, i) => moveMonth(first, i));

  function change(next: boolean) {
    setOpen(next);
    if (next) {
      setPeriod("");
      setCourse("");
    }
  }
  return (
    <Dialog open={open} onOpenChange={change}>
      <DialogTrigger asChild>
        <Button type="button" variant="outline" size="icon" aria-label="Buscar por mes o curso" title="Buscar" disabled={pending}>
          <Search aria-hidden="true" />
        </Button>
      </DialogTrigger>
      <DialogContent title="Buscar en el calendario">
        <form className="calendar-search-form" onSubmit={(event) => {
          event.preventDefault();
          if (!period && !course) return;
          setOpen(false);
          onSearch(period || (courses.find((c) => c.id === course)?.month ?? month), course);
        }}>
          <div>
            <label htmlFor="search-month">Mes</label>
            <NativeSelect id="search-month" value={period} onChange={(event) => setPeriod(event.target.value)}>
              <option value="">Elige un mes</option>
              {months.map((value) => <option key={value} value={value}>{periodLabel(value)}</option>)}
            </NativeSelect>
          </div>
          <div>
            <label htmlFor="search-course">Curso o charla</label>
            <NativeSelect id="search-course" value={course} onChange={(event) => setCourse(event.target.value)}>
              <option value="">Elige un curso o charla</option>
              {courses.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}
            </NativeSelect>
          </div>
          {(period || course) && <Button type="submit"><Search aria-hidden="true" /> Buscar</Button>}
        </form>
      </DialogContent>
    </Dialog>
  );
}
