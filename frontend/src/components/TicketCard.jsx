import { QRCodeSVG } from "qrcode.react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

import { Button } from "@/components/ui/button";
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
	AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { eventStart, formatEventSchedule } from "../lib/ticketing-time.js";

export default function TicketCard({ ticket, now, onCancel, cancelDisabled, cancelling }) {
	const { event, participantName, ticketId, checkedInAt } = ticket;
	const isCheckedIn = checkedInAt !== null;
	const canCancel = !isCheckedIn && now < eventStart(event);

	return (
		<article className="h-full min-w-0 break-words">
			<Card className="h-full gap-0 overflow-hidden py-0 shadow-none">
				<header className="flex flex-wrap items-start justify-between gap-3 border-b border-teal-100 bg-teal-50 p-5 sm:p-6">
					<h2 className="min-w-0 flex-1 text-lg leading-snug font-semibold text-teal-900">
						{event.title}
					</h2>
					<Badge variant="outline" className="border-slate-200 bg-white text-slate-700">
						<span className="sr-only">Status registrasi: </span>Terdaftar
					</Badge>
				</header>
				<CardContent className="flex flex-1 flex-col p-5 sm:p-6">
					<dl className="grid grid-cols-1 gap-5 text-sm leading-relaxed sm:grid-cols-2">
						<div className="min-w-0 sm:col-span-2">
							<dt className="text-slate-600">Nama peserta</dt>
							<dd className="mt-1 font-medium text-slate-900">
								{participantName}
							</dd>
						</div>
						<div>
							<dt className="text-slate-600">Tanggal dan waktu mulai</dt>
							<dd className="mt-1 font-medium text-slate-900">
								{formatEventSchedule(event)}
							</dd>
						</div>
						<div>
							<dt className="text-slate-600">Lokasi event</dt>
							<dd className="mt-1 font-medium text-slate-900">
								{event.location}, {event.city}
							</dd>
						</div>
						<div className="min-w-0 sm:col-span-2">
							<dt className="text-slate-600">Status kehadiran</dt>
							<dd className="mt-1 font-medium text-slate-900">{isCheckedIn ? "Sudah hadir" : "Belum tercatat"}</dd>
						</div>
						<div className="min-w-0 sm:col-span-2">
							<dt className="text-slate-600">ID tiket</dt>
							<dd className="mt-2 rounded-lg bg-slate-50 px-3 py-2 font-mono text-xs text-slate-900 break-all">
								{ticketId}
							</dd>
						</div>
					</dl>
					<div className="mt-6 flex flex-1 items-end justify-center border-t border-dashed border-slate-200 bg-white pt-5">
						<QRCodeSVG
							value={ticketId}
							size={160}
							marginSize={4}
							role="img"
							aria-label={`Kode QR tiket ${ticketId}`}
							title="Kode QR tiket"
						/>
					</div>
					{cancelling ? <p role="status" className="mt-4 text-center text-sm">Membatalkan registrasi…</p> : canCancel && (
						<AlertDialog>
							<AlertDialogTrigger asChild>
								<Button variant="outline" className="mt-4 min-h-11 w-full" disabled={cancelDisabled}>Batalkan Registrasi</Button>
							</AlertDialogTrigger>
							<AlertDialogContent>
								<AlertDialogHeader>
									<AlertDialogTitle>Batalkan Registrasi?</AlertDialogTitle>
									<AlertDialogDescription>
										Tiket kamu akan dibatalkan dan tidak dapat digunakan lagi. Kamu dapat mendaftar kembali selama kuota masih tersedia.
									</AlertDialogDescription>
								</AlertDialogHeader>
								<AlertDialogFooter>
									<AlertDialogCancel>Kembali</AlertDialogCancel>
									<AlertDialogAction variant="destructive" disabled={cancelDisabled} onClick={() => onCancel(ticket)}>Batalkan Registrasi</AlertDialogAction>
								</AlertDialogFooter>
							</AlertDialogContent>
						</AlertDialog>
					)}
				</CardContent>
			</Card>
		</article>
	);
}
