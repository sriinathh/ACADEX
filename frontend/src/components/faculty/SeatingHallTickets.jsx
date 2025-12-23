import React, { useState, useMemo, useEffect, useRef } from "react";
import QRCode from "qrcode";
import client from "../../api/client";
import { useToast } from "../../context/ToastContext";

const alpha = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");

function generateSeats(students, rows, seatsPerRow) {
  return students.map((s, i) => {
    const row = alpha[Math.floor(i / seatsPerRow)] || "Z";
    const seatNo = (i % seatsPerRow) + 1;
    return { ...s, seat: `${row}-${seatNo.toString().padStart(2, "0")}` };
  });
}

export default function SeatingHallTickets() {
  const toast = useToast();

  const [seating, setSeating] = useState([
    {
      id: 1,
      exam: "Mid Term - 1",
      room: "Block A - 203",
      rows: 3,
      seatsPerRow: 10,
      status: "Generated",
      students: [
        { roll: "21CSE001", name: "Akhil", email: "akhil@college.com", room: "203" },
        { roll: "21CSE045", name: "Diya", email: "diya@college.com", room: "203" },
      ],
    },
  ]);

  const [selected, setSelected] = useState(seating[0]);
  const [search, setSearch] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null); // student being edited
  const saveTimer = useRef(null);

  // 🔍 FILTER
  const filtered = useMemo(() => {
    if (!selected || !search) return selected?.students || [];
    return selected.students.filter(
      (s) =>
        s.name.toLowerCase().includes(search.toLowerCase()) ||
        s.roll.toLowerCase().includes(search.toLowerCase()) ||
        s.email.toLowerCase().includes(search.toLowerCase()) ||
        s.room.toLowerCase().includes(search.toLowerCase())
    );
  }, [selected, search]);

  // load persisted seating from backend (or localStorage fallback)
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const res = await client.get('/api/seating/load');
        const data = res?.data?.seating;
        if (mounted && data) {
          // if there is an array (saved), set
          setSeating(Array.isArray(data) ? data : [data]);
          setSelected(Array.isArray(data) && data.length ? data[0] : (data || selected));
          toast.success('Loaded saved seating');
          return;
        }
      } catch (err) {
        console.debug('load seating failed', err?.message || err);
      }

      // fallback to localStorage
      try {
        const raw = localStorage.getItem('seating_data');
        if (raw) {
          const parsed = JSON.parse(raw);
          if (mounted && parsed) {
            setSeating(parsed);
            setSelected(parsed[0] || selected);
            toast.info('Loaded seating from localStorage');
          }
        }
      } catch (e) {
        // ignore
      }
    })();
    return () => { mounted = false; };
  }, []);

  // ♻️ REGENERATE SEATS
  const regenerate = () => {
    const updated = generateSeats(
      selected.students,
      selected.rows,
      selected.seatsPerRow
    );
    const newSelected = { ...selected, students: updated };
    setSelected(newSelected);
    setSeating((prev) => prev.map((p) => (p.id === selected.id ? newSelected : p)));
    scheduleSave([...seating.map(s => (s.id === selected.id ? newSelected : s))]);
    toast.success("Seating updated");
  };

  // ✉️ SEND EMAIL
  const sendEmail = async (student) => {
    try {
      await client.post('/api/seating/send', {
        email: student.email,
        name: student.name,
        exam: selected.exam,
        date: selected.date || new Date(),
        room: student.room,
        seat: student.seat,
      });
      toast.success("Email sent to " + student.email);
    } catch {
      toast.error("Email failed");
    }
  };

  // 🧾 GENERATE HALL TICKET
  const exportTicket = async (student) => {
    const qr = await QRCode.toDataURL(`${student.roll}-${student.seat}`);

    // defensive check: ensure the QR is a valid data URL before writing it
    const isDataUrl = typeof qr === 'string' && /^data:[\w/+.-]+\/[\w.+-]+;base64,[A-Za-z0-9+/]+=*$/.test(qr);
    const w = window.open("", "_blank");
    // build ticket HTML; if QR is invalid, show a placeholder text instead of a broken <img>
    const qrHtml = isDataUrl ? `<img src="${qr}" width="120"/>` : `<div style="width:120px;height:120px;border:1px solid #ddd;display:flex;align-items:center;justify-content:center;color:#888;font-size:12px">No QR</div>`;
    w.document.write(`
      <div style="font-family:sans-serif;padding:20px">
        <h2>Hall Ticket</h2>
        <p><b>Exam:</b> ${selected.exam}</p>
        <p><b>Room:</b> ${student.room}</p>
        <p><b>Name:</b> ${student.name}</p>
        <p><b>Roll:</b> ${student.roll}</p>
        <p><b>Seat:</b> ${student.seat}</p>
        ${qrHtml}
        <br/><br/>
        <small>Issued on ${new Date().toLocaleString()}</small>
      </div>
    `);
    w.print();
  };

  // Schedule save (debounced) to backend and localStorage
  const scheduleSave = (newSeating) => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(async () => {
      try {
        // save to backend
        await client.post('/api/seating/save', { seating: newSeating });
        toast.info('Seating saved');
      } catch (err) {
        // fallback to localStorage
        try { localStorage.setItem('seating_data', JSON.stringify(newSeating)); }
        catch (e) { console.debug('localStorage save failed', e); }
      }
    }, 800);
  };

  // ➕ ADD STUDENT
  const addStudent = (e) => {
    e.preventDefault();
    const name = e.target.name.value.trim();
    const roll = e.target.roll.value.trim();
    const email = e.target.email.value.trim();
    const room = e.target.room.value.trim();

    if (!name || !roll || !email || !room) {
      toast.error("All fields required");
      return;
    }
    if (!email.includes("@")) {
      toast.error("Invalid email");
      return;
    }

    const updated = [...selected.students, { name, roll, email, room }];
    const withSeats = generateSeats(
      updated,
      selected.rows,
      selected.seatsPerRow
    );

    const updatedSeating = seating.map((p) => (p.id === selected.id ? { ...selected, students: withSeats } : p));
    setSelected({ ...selected, students: withSeats });
    setSeating(updatedSeating);
    scheduleSave(updatedSeating);

    toast.success("Student added");
    setShowModal(false);
  };

  // Edit student: open modal with prefilled values
  const openEdit = (student) => {
    setEditing(student);
    setShowModal(true);
  };

  const onEditSubmit = (e) => {
    e.preventDefault();
    const name = e.target.name.value.trim();
    const roll = e.target.roll.value.trim();
    const email = e.target.email.value.trim();
    const room = e.target.room.value.trim();
    if (!name || !roll || !email || !room) { toast.error('All fields required'); return; }
    const updatedStudents = selected.students.map(s => s.roll === editing.roll ? { ...s, name, roll, email, room } : s);
    const withSeats = generateSeats(updatedStudents, selected.rows, selected.seatsPerRow);
    const newSelected = { ...selected, students: withSeats };
    setSelected(newSelected);
    const updatedSeating = seating.map((p) => (p.id === selected.id ? newSelected : p));
    setSeating(updatedSeating);
    scheduleSave(updatedSeating);
    setShowModal(false);
    setEditing(null);
    toast.success('Student updated');
  };

  // Export selected students as CSV
  const exportCSV = () => {
    const rows = [ ['Roll','Name','Email','Room','Seat'] ];
    selected.students.forEach(s => rows.push([s.roll, s.name, s.email, s.room, s.seat]));
    const csv = rows.map(r => r.map(c => `"${String(c||'').replace(/"/g,'""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${selected.exam?.replace(/\s+/g,'_') || 'seating'}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Bulk email all students in selected
  const sendAllEmails = async () => {
    try {
      for (const s of selected.students) {
        // await sequentially to avoid SMTP limits
        // eslint-disable-next-line no-await-in-loop
        await client.post('/api/seating/send', { email: s.email, name: s.name, exam: selected.exam, date: selected.date || new Date(), room: s.room, seat: s.seat });
      }
      toast.success('Sent emails to all students');
    } catch (err) {
      console.error(err);
      toast.error('Bulk email failed');
    }
  };

  return (
    <div className="space-y-4">

      {/* HEADER */}
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold">Seating & Hall Tickets</h2>

        <button
          onClick={() => setShowModal(true)}
          className="px-3 py-2 bg-green-600 text-white rounded text-sm"
        >
          + Add Student
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">

        {/* LEFT LIST */}
        <div className="bg-white rounded-xl p-3 shadow-sm">
          <h3 className="font-semibold text-sm mb-2">Plans</h3>

          {seating.map((p) => (
            <button
              key={p.id}
              onClick={() => setSelected(p)}
              className={`w-full text-left p-2 rounded mb-1 ${
                selected.id === p.id
                  ? "bg-blue-100 border border-blue-400"
                  : "hover:bg-gray-50 border"
              }`}
            >
              <p className="font-medium">{p.exam}</p>
              <p className="text-xs text-gray-500">{p.room}</p>
            </button>
          ))}
        </div>

        {/* MIDDLE STUDENTS */}
        <div className="bg-white rounded-xl p-4 shadow-sm">
          <div className="flex justify-between mb-2">
            <p className="font-semibold text-sm">{selected.exam}</p>
            <p className="text-xs">{selected.room}</p>
          </div>

          <input
            className="w-full border rounded px-2 py-1 text-xs mb-2"
            placeholder="Search by name, roll, email or room..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <div className="flex items-center justify-between mb-2 gap-2">
            <div className="text-sm text-gray-600">Students ({selected.students?.length || 0})</div>
            <div className="flex gap-2">
              <button onClick={exportCSV} className="text-xs px-2 py-1 border rounded">Export CSV</button>
              <button onClick={sendAllEmails} className="text-xs px-2 py-1 border rounded">Email All</button>
            </div>
          </div>

          <div className="max-h-64 overflow-y-auto space-y-2">
            {filtered.map((s) => (
              <div
                key={s.roll}
                className="p-2 border rounded flex justify-between bg-gray-50"
              >
                <div>
                  <p className="font-medium">{s.name}</p>
                  <p className="text-xs text-gray-500">
                    {s.roll} • {s.email} • Room: {s.room}
                  </p>
                </div>

                <div className="text-right space-y-1">
                  <p className="font-semibold">{s.seat}</p>

                  <div className="flex gap-1">
                    <button
                      onClick={() => exportTicket(s)}
                      className="text-[10px] px-2 py-1 border rounded"
                    >
                      Ticket
                    </button>
                    <button
                      onClick={() => sendEmail(s)}
                      className="text-[10px] px-2 py-1 border rounded"
                    >
                      Email
                    </button>
                    <button
                      onClick={() => openEdit(s)}
                      className="text-[10px] px-2 py-1 border rounded"
                    >
                      Edit
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* RIGHT SETTINGS */}
        <div className="bg-white rounded-xl p-4 shadow-sm text-xs space-y-2">
          <label>Rows</label>
          <input
            type="number"
            value={selected.rows}
            onChange={(e) => {
              const rowsVal = Number(e.target.value);
              const newSelected = { ...selected, rows: rowsVal };
              setSelected(newSelected);
              const updatedSeating = seating.map((p) => (p.id === selected.id ? newSelected : p));
              setSeating(updatedSeating);
              scheduleSave(updatedSeating);
            }}
            className="w-full border rounded px-2 py-1"
          />

          <label>Seats per row</label>
          <input
            type="number"
            value={selected.seatsPerRow}
            onChange={(e) => {
              const val = Number(e.target.value);
              const newSelected = { ...selected, seatsPerRow: val };
              setSelected(newSelected);
              const updatedSeating = seating.map((p) => (p.id === selected.id ? newSelected : p));
              setSeating(updatedSeating);
              scheduleSave(updatedSeating);
            }}
            className="w-full border rounded px-2 py-1"
          />

          <button
            onClick={regenerate}
            className="w-full mt-2 bg-blue-600 text-white py-1 rounded"
          >
            Apply Layout
          </button>
        </div>
      </div>

      {/* MODAL ADD */}
      {showModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center">
          <form
            onSubmit={editing ? onEditSubmit : addStudent}
            className="bg-white rounded-xl p-4 w-80 space-y-2 shadow-lg"
          >
            <h3 className="font-semibold text-sm mb-1">{editing ? 'Edit Student' : 'Add Student'}</h3>

            <input name="name" defaultValue={editing?.name || ''} placeholder="Name" className="w-full border rounded px-2 py-1 text-xs" required />
            <input name="roll" defaultValue={editing?.roll || ''} placeholder="Roll No" className="w-full border rounded px-2 py-1 text-xs" required />
            <input name="email" defaultValue={editing?.email || ''} placeholder="Email ID" className="w-full border rounded px-2 py-1 text-xs" required />
            <input name="room" defaultValue={editing?.room || ''} placeholder="Room No" className="w-full border rounded px-2 py-1 text-xs" required />

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => { setShowModal(false); setEditing(null); }}
                className="px-3 py-1 border rounded text-xs"
              >
                Cancel
              </button>

              <button
                type="submit"
                className="px-3 py-1 bg-green-600 text-white rounded text-xs"
              >
                {editing ? 'Save' : 'Add'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
