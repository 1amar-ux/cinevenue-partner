import React, { useState } from "react";
import { Sparkles, Save, X, Info, Volume2, Monitor, Wrench, CheckCircle2 } from "lucide-react";

interface AddScreenProps {
  onSave: (screen: any) => void;
  onCancel: () => void;
}

const AVAILABLE_FACILITIES = [
  "Dolby Atmos",
  "4K Laser Projection",
  "Push Back Seats",
  "Recliner VIP Tiers",
  "Wheelchair Accessible",
  "In-Seat Food Delivery",
  "Active 3D Depth",
  "IMAX High Frame Rate"
];

export default function AddScreen({ onSave, onCancel }: AddScreenProps) {
  const [name, setName] = useState("");
  const [screenNumber, setScreenNumber] = useState<number>(1);
  const [type, setType] = useState<string>("Dolby Atmos");
  const [soundSystem, setSoundSystem] = useState("Dolby Atmos 7.1 Immersive");
  const [projection, setProjection] = useState("4K RGB Laser Christie CP4420");
  const [status, setStatus] = useState<"ACTIVE" | "INACTIVE" | "MAINTENANCE">("ACTIVE");
  const [rowCount, setRowCount] = useState(8);
  const [seatsPerRow, setSeatsPerRow] = useState(14);
  const [facilities, setFacilities] = useState<string[]>([
    "Dolby Atmos",
    "4K Laser Projection",
    "Push Back Seats"
  ]);

  const toggleFacility = (facility: string) => {
    if (facilities.includes(facility)) {
      setFacilities(facilities.filter(f => f !== facility));
    } else {
      setFacilities([...facilities, facility]);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    // Generate row letters (A, B, C...)
    const rowLetters = Array.from({ length: rowCount }, (_, i) =>
      String.fromCharCode(65 + i)
    );

    const newScreen = {
      name: name.trim(),
      screenNumber,
      type,
      screenType: type,
      soundSystem,
      projection,
      status,
      rows: rowLetters,
      seatsPerRow,
      totalCapacity: rowCount * seatsPerRow,
      capacity: rowCount * seatsPerRow,
      facilities
    };

    onSave(newScreen);
  };

  return (
    <div className="bg-[#121215] border border-white/10 rounded-2xl p-6 md:p-8 space-y-6 shadow-2xl text-left max-w-2xl mx-auto">
      <div className="flex justify-between items-center border-b border-white/5 pb-4">
        <div>
          <h3 className="text-base font-bold text-text-primary tracking-wide flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-gold" />
            <span>Provision New Screening Hall</span>
          </h3>
          <p className="text-xs text-text-secondary mt-0.5">
            Configure dynamic multi-screen parameters, digital sound engines, and physical capacity
          </p>
        </div>
        <button
          onClick={onCancel}
          className="p-1.5 rounded-full bg-white/5 hover:bg-white/10 text-text-secondary hover:text-text-primary cursor-pointer border-0"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="sm:col-span-2 flex flex-col gap-1.5">
            <label className="font-bold text-text-secondary uppercase tracking-wider text-[10px]">
              Screen Name / Label
            </label>
            <input
              type="text"
              required
              className="bg-white/[0.02] border border-white/10 hover:border-white/20 px-3.5 py-2.5 rounded-xl text-text-primary focus:border-gold focus:outline-none transition-all"
              placeholder="e.g. Screen 4 (IMAX Laser 4K)"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="font-bold text-text-secondary uppercase tracking-wider text-[10px]">
              Screen Number
            </label>
            <input
              type="number"
              min="1"
              max="50"
              required
              className="bg-white/[0.02] border border-white/10 hover:border-white/20 px-3.5 py-2.5 rounded-xl text-text-primary focus:border-gold focus:outline-none"
              value={screenNumber}
              onChange={(e) => setScreenNumber(Number(e.target.value))}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="font-bold text-text-secondary uppercase tracking-wider text-[10px]">
              Screen Type
            </label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value)}
              className="bg-white/[0.02] border border-white/10 hover:border-white/20 px-3 py-2.5 rounded-xl text-text-primary focus:outline-none cursor-pointer"
            >
              <option value="Dolby Atmos" className="bg-[#0A0A0B]">Dolby Atmos</option>
              <option value="IMAX" className="bg-[#0A0A0B]">IMAX Laser</option>
              <option value="4DX" className="bg-[#0A0A0B]">4DX Motion</option>
              <option value="Luxe Recliner" className="bg-[#0A0A0B]">Luxe Recliner Lounge</option>
              <option value="3D" className="bg-[#0A0A0B]">RealD 3D</option>
              <option value="2D" className="bg-[#0A0A0B]">Standard 2D</option>
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="font-bold text-text-secondary uppercase tracking-wider text-[10px]">
              Total Rows Count
            </label>
            <input
              type="number"
              min="2"
              max="20"
              required
              className="bg-white/[0.02] border border-white/10 hover:border-white/20 px-3.5 py-2 rounded-xl text-text-primary focus:border-gold focus:outline-none"
              value={rowCount}
              onChange={(e) => setRowCount(Number(e.target.value))}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="font-bold text-text-secondary uppercase tracking-wider text-[10px]">
              Seats Per Row
            </label>
            <input
              type="number"
              min="4"
              max="30"
              required
              className="bg-white/[0.02] border border-white/10 hover:border-white/20 px-3.5 py-2 rounded-xl text-text-primary focus:border-gold focus:outline-none"
              value={seatsPerRow}
              onChange={(e) => setSeatsPerRow(Number(e.target.value))}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="font-bold text-text-secondary uppercase tracking-wider text-[10px]">
              Sound Processor
            </label>
            <input
              type="text"
              className="bg-white/[0.02] border border-white/10 hover:border-white/20 px-3.5 py-2 rounded-xl text-text-primary focus:border-gold focus:outline-none"
              value={soundSystem}
              onChange={(e) => setSoundSystem(e.target.value)}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="font-bold text-text-secondary uppercase tracking-wider text-[10px]">
              Projection Engine
            </label>
            <input
              type="text"
              className="bg-white/[0.02] border border-white/10 hover:border-white/20 px-3.5 py-2 rounded-xl text-text-primary focus:border-gold focus:outline-none"
              value={projection}
              onChange={(e) => setProjection(e.target.value)}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="font-bold text-text-secondary uppercase tracking-wider text-[10px]">
              Operational Status
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as any)}
              className="bg-white/[0.02] border border-white/10 hover:border-white/20 px-3 py-2.5 rounded-xl text-text-primary focus:outline-none cursor-pointer"
            >
              <option value="ACTIVE" className="bg-[#0A0A0B]">ACTIVE (Operational)</option>
              <option value="MAINTENANCE" className="bg-[#0A0A0B]">MAINTENANCE (Guarded)</option>
              <option value="INACTIVE" className="bg-[#0A0A0B]">INACTIVE (Offline)</option>
            </select>
          </div>
        </div>

        {/* Facilities selection */}
        <div className="space-y-2">
          <label className="font-bold text-text-secondary uppercase tracking-wider text-[10px]">
            Auditorium Features & Facilities
          </label>
          <div className="flex flex-wrap gap-2">
            {AVAILABLE_FACILITIES.map((facility) => {
              const selected = facilities.includes(facility);
              return (
                <button
                  type="button"
                  key={facility}
                  onClick={() => toggleFacility(facility)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-mono font-bold transition-all border cursor-pointer ${
                    selected
                      ? "bg-gold/15 text-gold border-gold/40 shadow-sm"
                      : "bg-white/[0.02] text-zinc-400 border-white/10 hover:border-white/20 hover:text-white"
                  }`}
                >
                  {selected ? `✓ ${facility}` : `+ ${facility}`}
                </button>
              );
            })}
          </div>
        </div>

        {/* Matrix Grid Estimate */}
        <div className="p-3.5 bg-gold/5 border border-gold/10 rounded-xl flex gap-2.5 items-start">
          <Info className="w-4 h-4 text-gold shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <p className="font-bold text-[10px] uppercase text-gold">Auditorium Blueprint Estimate</p>
            <p className="text-[11px] text-text-secondary leading-relaxed">
              This layout configuration creates a grid of <span className="font-mono text-text-primary font-bold">{rowCount} rows</span> (A to {String.fromCharCode(64 + rowCount)}) with <span className="font-mono text-text-primary font-bold">{seatsPerRow} seats</span> each, resulting in a total capacity of <span className="font-mono text-gold font-bold">{rowCount * seatsPerRow} seats</span>. Independent seat categories and blocked seats can be adjusted in the Seat Layout editor.
            </p>
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-3 justify-end pt-2">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2.5 bg-white/5 hover:bg-white/10 text-text-secondary rounded-xl font-bold uppercase tracking-wider transition-colors cursor-pointer border-0"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-5 py-2.5 bg-gold hover:bg-gold-light text-black rounded-xl font-bold uppercase tracking-wider transition-colors flex items-center gap-2 cursor-pointer border-0 shadow-lg shadow-gold/10"
          >
            <Save className="w-4 h-4 stroke-[2.5]" />
            <span>Provision Screen</span>
          </button>
        </div>
      </form>
    </div>
  );
}
