import React, { useEffect, useState } from 'react';
import client from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { motion } from 'framer-motion';
import { Plus, Trash2, Download, Grid, Users, Building2, FileSpreadsheet } from 'lucide-react';

export default function SeatingGenerator() {

  const [loading, setLoading] = useState(false);
  const [studentsFile, setStudentsFile] = useState(null);

  const [rooms, setRooms] = useState([
    { name: 'A101', rows: 6, cols: 5 }
  ]);

  const [examList, setExamList] = useState([]);
  const [selectedExam, setSelectedExam] = useState('');

  const [seatingMap, setSeatingMap] = useState(null);

  const toast = useToast();

  // LOAD EXAMS
  useEffect(() => {
    client.get('/api/exam/list').then(r => setExamList(r.data || []));
  }, []);

  // ADD ROOM
  const addRoom = () => {
    setRooms(r => [...r, { name: '', rows: 5, cols: 5 }]);
  };

  // REMOVE ROOM
  const removeRoom = (i) => {
    setRooms(r => r.filter((_, idx) => idx !== i));
  };

  // UPDATE ROOM FIELD
  const updateRoom = (i, key, val) => {
    const updated = [...rooms];
    updated[i][key] = val;
    setRooms(updated);
  };

  // GENERATE SEATING
  const handleGenerate = async () => {
    if (!selectedExam) return toast.error('Select exam first');

    setLoading(true);

    try {
      const fd = new FormData();
      if (studentsFile) fd.append('studentsCsv', studentsFile);
      fd.append('rooms', JSON.stringify(rooms));
      fd.append('examId', selectedExam);

      const res = await client.post('/api/exam/seating/generate', fd, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      setSeatingMap(res.data);
      toast.success('Seating generated');
    } catch (err) {
      toast.error('Failed to generate seating');
    }

    setLoading(false);
  };

  const downloadPDF = () => {
    window.open(`/api/exam/seating/export/${selectedExam}`, '_blank');
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white border border-gray-200 rounded-2xl shadow-sm p-6 space-y-6"
    >

      {/* HEADER */}
      <div className="flex items-center gap-2">
        <Grid className="w-6 h-6 text-blue-600" />
        <h3 className="text-xl font-bold text-gray-800">Seating Arrangement Generator</h3>
      </div>

      {/* EXAM SELECT */}
      <div>
        <label className="text-sm font-medium text-gray-700">Select Exam</label>
        <select
          value={selectedExam}
          onChange={(e) => setSelectedExam(e.target.value)}
          className="border rounded-lg p-2 w-full mt-1"
        >
          <option value="">Choose exam</option>
          {examList.map(ex => (
            <option key={ex._id} value={ex._id}>
              {ex.title} – {ex.date}
            </option>
          ))}
        </select>
      </div>

      {/* STUDENT CSV */}
      <div>
        <label className="text-sm font-medium text-gray-700">Upload Student CSV</label>
        <input
          type="file"
          accept=".csv"
          onChange={(e) => setStudentsFile(e.target.files[0])}
          className="mt-2 text-sm"
        />
      </div>

      {/* ROOMS EDITOR */}
      <div>
        <label className="text-sm font-medium text-gray-700 mb-2 block">
          Rooms & Layout
        </label>

        <div className="space-y-3">
          {rooms.map((r, i) => (
            <div
              key={i}
              className="border rounded-lg p-3 flex flex-wrap gap-3 items-center bg-gray-50"
            >
              <input
                placeholder="Room Name"
                value={r.name}
                onChange={(e) => updateRoom(i, 'name', e.target.value)}
                className="border rounded p-2 w-24"
              />

              <input
                type="number"
                placeholder="Rows"
                value={r.rows}
                onChange={(e) => updateRoom(i, 'rows', e.target.value)}
                className="border rounded p-2 w-20"
              />

              <input
                type="number"
                placeholder="Cols"
                value={r.cols}
                onChange={(e) => updateRoom(i, 'cols', e.target.value)}
                className="border rounded p-2 w-20"
              />

              <button
                onClick={() => removeRoom(i)}
                className="p-2 text-red-500 hover:bg-red-50 rounded"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>

        <button
          onClick={addRoom}
          className="mt-3 flex items-center gap-1 px-3 py-2 bg-blue-600 text-white rounded-lg"
        >
          <Plus className="w-4 h-4" /> Add Room
        </button>
      </div>

      {/* GENERATE BUTTON */}
      <div className="flex justify-end">
        <button
          disabled={loading}
          onClick={handleGenerate}
          className="px-4 py-2 bg-green-600 text-white rounded-lg"
        >
          {loading ? 'Generating...' : 'Generate Seating'}
        </button>
      </div>

      {/* SEATING PREVIEW */}
      {seatingMap && (
        <div className="border-t pt-4 space-y-4">

          <h4 className="text-sm font-semibold text-gray-700">
            Seating Result
          </h4>

          {Object.keys(seatingMap).map(room => (
            <div key={room} className="border rounded-xl p-4 bg-gray-50">
              <div className="flex items-center gap-2 mb-2">
                <Building2 className="w-5 h-5 text-blue-600" />
                <div className="font-semibold text-gray-900">{room}</div>
              </div>

              <div className="grid gap-1">
                {seatingMap[room].map((row, rIndex) => (
                  <div key={rIndex} className="flex gap-1">
                    {row.map((seat, cIndex) => (
                      <div
                        key={cIndex}
                        className="w-12 h-10 border rounded flex items-center justify-center text-xs bg-white"
                      >
                        {seat ? `${seat.rollNo}` : '-'}
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          ))}

          {/* EXPORT PDF */}
          <div className="flex gap-3">
            <button
              onClick={downloadPDF}
              className="px-4 py-2 bg-blue-700 text-white rounded-lg flex items-center gap-1"
            >
              <Download className="w-4 h-4" /> Download Seating PDF
            </button>

            <button
              onClick={() => window.open(`/api/exam/seating/export/${selectedExam}/excel`)}
              className="px-4 py-2 bg-gray-700 text-white rounded-lg flex items-center gap-2"
            >
              <FileSpreadsheet className="w-4 h-4" /> Export Excel
            </button>
          </div>
        </div>
      )}
    </motion.div>
  );
}
