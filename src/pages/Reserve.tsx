import { useEffect, useMemo, useState } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Calendar, Clock, Users, CheckCircle, XCircle, Map, TableProperties } from "lucide-react";
import { toast } from "sonner";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

type DiningTable = {
  id: string;
  name: string;
  floor: string;
  seats: number;
  status?: "available" | "occupied";
};

const Reserve = () => {
  // Settings from admin
  const [settings, setSettings] = useState<{ openingTime: number; closingTime: number; intervalMinutes: number; defaultDuration: number } | null>(null);

  const [when, setWhen] = useState<string>(new Date().toISOString());
  const [dateStr, setDateStr] = useState<string>(() => new Date(Date.now() - new Date().getTimezoneOffset()*60000).toISOString().slice(0,10));
  const [slots, setSlots] = useState<Array<{ time: string; available: number }>>([]);
  const [selectedTime, setSelectedTime] = useState<string>("");
  const [duration, setDuration] = useState<number>(90);
  const [tables, setTables] = useState<DiningTable[]>([]);
  const [selectedTable, setSelectedTable] = useState<string | null>(null);
  const [isLoadingTables, setIsLoadingTables] = useState(false);
  const [partySize, setPartySize] = useState<number>(2);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [notes, setNotes] = useState("");
     // Floorplan positions for seeded tables (T1..T13) - Responsive
   const TABLE_POSITIONS: Record<string, { top: string; left: string }> = {
     // Row 1 (top)
     T1: { top: "8%", left: "10%" },
     T2: { top: "8%", left: "35%" },
     T3: { top: "8%", left: "60%" },
     T4: { top: "8%", left: "85%" },
     // Row 2 (middle)
     T5: { top: "40%", left: "5%" },
     T6: { top: "40%", left: "25%" },
     T7: { top: "40%", left: "45%" },
     T8: { top: "40%", left: "65%" },
     T9: { top: "40%", left: "85%" },
     // Row 3 (bottom)
     T10: { top: "72%", left: "10%" },
     T11: { top: "72%", left: "35%" },
     T12: { top: "72%", left: "60%" },
     T13: { top: "72%", left: "85%" },
   };

  // Load global reservation settings
  useEffect(() => {
    (async () => {
      try {
        const res = await fetch('/api/settings');
        if (res.ok) {
          const s = await res.json();
          setSettings(s);
          if (typeof s.defaultDuration === 'number') setDuration(s.defaultDuration);
        }
      } catch {}
    })();
  }, []);

  const loadTables = async () => {
    setIsLoadingTables(true);
    try {
      const atParam = new Date(when).toISOString();
      const res = await fetch(`/api/tables?at=${encodeURIComponent(atParam)}`);
      const data = await res.json();
      setTables(data.tables);
      // If backend provides settings, sync defaults (only first load)
      if (data.settings) {
        if (typeof data.settings.defaultDuration === 'number') setDuration(data.settings.defaultDuration);
      }
    } catch (e) {
      toast.error("Failed to load tables");
    } finally {
      setIsLoadingTables(false);
    }
  };

  // Slot helpers
  const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);
  const toHuman = (hhmm: string) => {
    const [hh, mm] = hhmm.split(":");
    let h = Number(hh);
    const ampm = h >= 12 ? "PM" : "AM";
    if (h === 0) h = 12; else if (h > 12) h -= 12;
    return `${h}:${mm} ${ampm}`;
  };
  const generateTimeSlots = (open: number, close: number, interval: number) => {
    const list: string[] = [];
    for (let h = open; h < close; h++) {
      for (let m = 0; m < 60; m += interval) {
        list.push(`${pad(h)}:${pad(m)}`);
      }
    }
    return list;
  };
  const buildIsoFromLocal = (date: string, hhmm: string) => new Date(`${date}T${hhmm}:00`).toISOString();

  const loadSlotsAvailability = async () => {
    const openH = settings?.openingTime ?? 12;
    const closeH = settings?.closingTime ?? 22;
    const interval = settings?.intervalMinutes ?? 30;
    const times = generateTimeSlots(openH, closeH, interval);
    const results = await Promise.all(times.map(async (t) => {
      const atIso = buildIsoFromLocal(dateStr, t);
      const res = await fetch(`/api/tables?at=${encodeURIComponent(atIso)}`);
      if (!res.ok) return { time: t, available: 0 };
      const data = await res.json();
      const count = (data.tables || []).filter((tb: DiningTable) => tb.status !== 'occupied' && tb.seats >= partySize).length;
      return { time: t, available: count };
    }));
    setSlots(results);
    const now = new Date();
    const preferred = results.find(r => r.available > 0 && new Date(buildIsoFromLocal(dateStr, r.time)) > now) || results.find(r => r.available > 0);
    if (preferred) {
      setSelectedTime(preferred.time);
      setWhen(buildIsoFromLocal(dateStr, preferred.time));
      setSelectedTable(null);
    }
  };

  useEffect(() => {
    if (settings) loadSlotsAvailability();
  }, [dateStr, partySize, settings]);

  useEffect(() => {
    loadTables();
    const t = setInterval(() => {
      loadTables();
    }, 15000);
    return () => clearInterval(t);
  }, [when]);

  const handleReserve = async () => {
    if (!selectedTable) {
      toast.error("Please select a table");
      return;
    }
    if (!name || !phone) {
      toast.error("Enter your name and phone");
      return;
    }
    try {
      const payload = {
        tableId: selectedTable,
        customerName: name,
        customerPhone: phone,
        partySize,
        startTime: new Date(when).toISOString().slice(0,19).replace('T',' '),
        durationMinutes: duration,
        notes
      };
      const res = await fetch("/api/reservations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      if (res.status === 409) {
        toast.error("Selected time is not available for this table");
        return;
      }
      if (!res.ok) throw new Error("Failed to create reservation");
      const created: Reservation = await res.json();
      toast.success("Reservation Confirmed", { description: `Table ${tables.find(t=>t.id===created.tableId)?.name} reserved.` });
      setSelectedTable(null);
      setName(""); setPhone(""); setNotes("");
      loadTables();
    } catch (e:any) {
      toast.error(e.message || "Failed to reserve table");
    }
  };

  const availableTables = useMemo(() => tables, [tables]);

  return (
    <div className="min-h-screen bg-background font-body">
      <Header />
      <div className="container mx-auto px-4 py-24">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold text-foreground mb-2 flex items-center gap-2">
              <TableProperties className="h-6 w-6 text-primary" /> Reserve a Table
            </h1>
            <p className="text-muted-foreground">Choose a time and table, then confirm your reservation.</p>
          </div>
        </div>

                 <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
           {/* Left: Controls */}
           <div className="lg:col-span-1 space-y-6 order-2 lg:order-1 relative z-20">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2"><Calendar className="h-5 w-5 text-primary"/> Reservation Time</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 gap-4">
                  <div>
                    <Label className="mb-1 block">Date</Label>
                    <Input type="date" value={dateStr} onChange={(e)=>{ setDateStr(e.target.value); }} />
                  </div>
                  <div>
                    <Label className="mb-1 block flex items-center gap-2"><Clock className="h-4 w-4"/> Time (Open {toHuman(`${pad(settings?.openingTime ?? 12)}:00`)} – {toHuman(`${pad(settings?.closingTime ?? 22)}:00`)})
                    </Label>
                    <Select value={selectedTime} onValueChange={(val)=>{ setSelectedTime(val); setWhen(buildIsoFromLocal(dateStr, val)); setSelectedTable(null); }}>
                      <SelectTrigger className="w-full"><SelectValue placeholder="Select a time" /></SelectTrigger>
                      <SelectContent className="z-50 max-h-[260px] overflow-auto">
                        {slots.map(s => (
                          <SelectItem key={s.time} value={s.time} disabled={s.available === 0}>
                            {toHuman(s.time)} {s.available === 0 ? '— Unavailable' : `— ${s.available} table(s)`}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div>
                  <Label className="mb-1 block flex items-center gap-2"><Clock className="h-4 w-4"/> Duration (minutes)</Label>
                  <Input type="number" min={30} step={15} value={duration} onChange={(e)=>setDuration(Number(e.target.value||90))} />
                </div>
                <div>
                  <Label className="mb-1 block flex items-center gap-2"><Users className="h-4 w-4"/> Party Size</Label>
                  <Input type="number" min={1} value={partySize} onChange={(e)=>setPartySize(Number(e.target.value||2))} />
                  {slots.length > 0 && selectedTime && slots.find(s=>s.time===selectedTime)?.available === 0 && (
                    <div className="text-xs text-red-600 mt-1">Selected time is full. Please pick another time.</div>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2"><Map className="h-5 w-5 text-primary"/> Your Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label className="mb-1 block">Full Name</Label>
                  <Input value={name} onChange={(e)=>setName(e.target.value)} placeholder="e.g., John Doe" />
                </div>
                <div>
                  <Label className="mb-1 block">Phone Number</Label>
                  <Input value={phone} onChange={(e)=>setPhone(e.target.value)} placeholder="(555) 123-4567" />
                </div>
                <div>
                  <Label className="mb-1 block">Notes</Label>
                  <textarea className="w-full min-h-[90px] border rounded-md px-3 py-2 bg-background" value={notes} onChange={(e)=>setNotes(e.target.value)} placeholder="Special requests..." />
                </div>
                <Button className="w-full bg-gradient-to-r from-green-500 to-green-600 text-white" disabled={!selectedTable || isLoadingTables} onClick={handleReserve}>
                  {selectedTable ? "Confirm Reservation" : "Select a Table First"}
                </Button>
              </CardContent>
            </Card>
          </div>

                     {/* Right: Table Map */}
           <div className="lg:col-span-2 order-1 lg:order-2">
             <Card className="shadow-lg">
               <CardHeader>
                 <CardTitle>Ground Floor Map</CardTitle>
               </CardHeader>
               <CardContent className="overflow-visible">
                 <div className="relative h-[300px] sm:h-[400px] md:h-[500px] lg:h-[560px] bg-muted/40 rounded-lg">
                  {availableTables.map((t) => {
                    const isSelected = selectedTable === t.id;
                    const isOccupied = t.status === 'occupied';
                    const pos = TABLE_POSITIONS[t.name] || { top: '50%', left: '50%' };
                    return (
                      <button
                        key={t.id}
                        disabled={isOccupied}
                        onClick={() => setSelectedTable(isSelected ? null : t.id)}
                                                 className={`absolute -translate-x-1/2 -translate-y-1/2 w-16 h-16 sm:w-20 sm:h-20 md:w-24 md:h-24 lg:w-28 lg:h-28 rounded-xl border overflow-hidden group transition-all duration-300 hover:scale-110 hover:shadow-lg ${
                          isOccupied 
                            ? 'border-red-300 bg-red-50/50 cursor-not-allowed' 
                            : isSelected 
                              ? 'border-green-400 ring-2 ring-green-400 bg-green-50/50 shadow-lg' 
                              : 'border-border hover:border-primary hover:bg-primary/5 hover:shadow-md'
                        }`}
                        style={{ top: pos.top, left: pos.left }}
                      >
                        {/* Table image */}
                        <img src="/table.png" alt="table" className={`absolute inset-0 w-full h-full object-cover transition-all duration-300 ${isOccupied ? 'grayscale opacity-50' : 'group-hover:brightness-110'}`} />
                        {/* gradient overlay */}
                        <div className={`absolute inset-0 transition-all duration-300 ${
                          isSelected 
                            ? 'bg-green-500/20' 
                            : isOccupied 
                              ? 'bg-red-500/15' 
                              : 'bg-black/0 group-hover:bg-primary/10'
                        }`}></div>
                        {/* Labels */}
                        <div className="relative z-10 h-full w-full flex flex-col items-center justify-center text-foreground">
                                                     <div className="text-xs sm:text-sm font-semibold drop-shadow-sm">{t.name}</div>
                           <div className="text-[10px] sm:text-xs opacity-80">Seats {t.seats}</div>
                                                     <div className="absolute top-1 right-1">
                             {isOccupied ? (
                               <Badge className="bg-red-600 text-white text-[8px] sm:text-xs px-1 py-0.5">Busy</Badge>
                             ) : isSelected ? (
                               <Badge className="bg-green-600 text-white text-[8px] sm:text-xs px-1 py-0.5">Selected</Badge>
                             ) : (
                               <Badge variant="outline" className="text-[8px] sm:text-xs px-1 py-0.5">Free</Badge>
                             )}
                           </div>
                                                     <div className="absolute bottom-1 left-1/2 -translate-x-1/2">
                             {isOccupied ? <XCircle className="h-3 w-3 sm:h-4 sm:w-4 text-red-600"/> : isSelected ? <CheckCircle className="h-3 w-3 sm:h-4 sm:w-4 text-green-600"/> : null}
                           </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
};

export default Reserve;


