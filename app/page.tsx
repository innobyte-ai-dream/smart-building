'use client';

import dynamic from 'next/dynamic';
import { useState, useEffect, useMemo } from 'react';
import { Building2, Clock, Bell, Thermometer, Zap, Activity, AlertCircle, X, Wind, Droplet, Fan, Gauge, Snowflake, Power } from 'lucide-react';
import { useEquipmentStore, getFloorFromY } from '@/store/equipmentStore';

// Dynamic import 3D (client only)
const Scene3D = dynamic(() => import('@/components/Scene/Scene3D'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full flex items-center justify-center">
      <div className="text-center">
        <div className="w-16 h-16 border-4 border-primary-teal border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        <p className="text-white text-xl font-bold">Loading 3D Scene...</p>
        <p className="text-gray-400 text-sm mt-2">Initializing Building Visualization</p>
      </div>
    </div>
  ),
});

// Extended equipment types
type EquipmentStatus = 'online' | 'warning' | 'critical';
type EquipmentType = 'hvac' | 'chiller' | 'ahu' | 'pau' | 'exhaust' | 'cooling_tower' | 'elevator' | 'water';

type Equipment = {
  id: string;
  name: string;
  type: EquipmentType;
  floor: string;
  status: EquipmentStatus;
  // Common
  isOn?: boolean;
  power?: number;
  // Chiller
  capacity?: number;
  chwst?: number;
  chwrt?: number;
  cop?: number;
  load?: number;
  // Cooling Tower
  waterTempIn?: number;
  waterTempOut?: number;
  fanSpeed?: number;
  // AHU
  sat?: number;
  rat?: number;
  filterStatus?: number;
  airflow?: number;
  // PAU
  freshAirFlow?: number;
  co2Level?: number;
  humidity?: number;
  // Elevator
  currentFloor?: number;
  direction?: string;
  occupancy?: number;
  // Water
  level?: number;
  pumpStatus?: string;
  // Legacy HVAC
  temp?: number;
  setPoint?: number;
};

// Equipment type labels
const equipmentTypeLabels: Record<EquipmentType, string> = {
  hvac: 'HVAC Unit',
  chiller: 'Chiller',
  ahu: 'Air Handling Unit',
  pau: 'Primary Air Unit',
  exhaust: 'Exhaust Fan',
  cooling_tower: 'Cooling Tower',
  elevator: 'Elevator',
  water: 'Water Tank',
};

export default function Home() {
  const [time, setTime] = useState(new Date());
  const [selectedEquip, setSelectedEquip] = useState<Equipment | null>(null);
  const [showControl, setShowControl] = useState(false);
  const [controlTemp, setControlTemp] = useState(24);
  const [selectedFloor, setSelectedFloor] = useState('ALL');
  const [isHydrated, setIsHydrated] = useState(false);
  const [todayEnergy, setTodayEnergy] = useState(0);
  const [energyCost, setEnergyCost] = useState(0);

  // Equipment store for realistic energy calculations
  const {
    equipmentList,
    toggleEquipment,
    updateAllPower,
    getEquipmentById,
    getTotalPower,
    getActiveCount,
    getPowerByCategory,
    getTodayEnergy,
    getEnergyCost,
  } = useEquipmentStore();

  // Memoize expensive calculations to prevent recalculation on every render
  const totalPower = useMemo(() => getTotalPower(), [equipmentList]);
  const activeCount = useMemo(() => getActiveCount(), [equipmentList]);
  const powerByCategory = useMemo(() => getPowerByCategory(), [equipmentList]);

  useEffect(() => {
    setIsHydrated(true);
  }, []);

  useEffect(() => {
    if (!isHydrated) return;
    setTodayEnergy(getTodayEnergy());
    setEnergyCost(getEnergyCost());
  }, [equipmentList, getEnergyCost, getTodayEnergy, isHydrated]);

  useEffect(() => {
    // Update time every second (lightweight)
    const timeTimer = setInterval(() => {
      setTime(new Date());
    }, 1000);

    // Update power values less frequently (heavy operation)
    const powerTimer = setInterval(() => {
      updateAllPower();
    }, 5000);

    return () => {
      clearInterval(timeTimer);
      clearInterval(powerTimer);
    };
  }, [updateAllPower]);

  const handleEquipmentClick = (equip: Equipment) => {
    setSelectedEquip(equip);
    setShowControl(false);
    if (equip.setPoint) setControlTemp(equip.setPoint);
  };

  const handleApplyControl = () => {
    alert(`Temperature set to ${controlTemp}°C\nChanges applied successfully!`);
    setShowControl(false);
  };

  return (
    <main className="h-screen w-screen overflow-hidden bg-bg-dark flex flex-col">
      {/* Header */}
      <header className="h-16 glass-effect border-b border-white/10 flex items-center justify-between px-6 z-20">
        <div className="flex items-center gap-4">
          <Building2 className="w-8 h-8 text-primary-teal" />
          <div>
            <h1 className="text-xl font-bold">Smart Building Platform</h1>
            <p className="text-xs text-gray-400">Siam Paragon - Demo Building</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-primary-teal" />
          <span className="font-mono text-sm" suppressHydrationWarning>{time.toLocaleTimeString('en-US', { hour12: false })}</span>
        </div>
        <div className="flex items-center gap-4">
          <button className="relative p-2 hover:bg-white/10 rounded-lg">
            <Bell className="w-5 h-5" />
            <span className="absolute -top-1 -right-1 bg-status-critical text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center animate-pulse">3</span>
          </button>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 bg-status-normal rounded-full animate-pulse" />
            <span className="text-sm">System Online</span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 relative">
        {/* 3D Scene */}
        <div className="absolute inset-0">
          <Scene3D onEquipmentClick={handleEquipmentClick} selectedFloor={selectedFloor} />
        </div>

        {/* Floor Selector */}
        <div className="absolute left-6 top-6 glass-effect rounded-lg p-3 z-10">
          <div className="text-xs font-bold text-primary-teal mb-2">FLOORS</div>
          {['ALL', 'Rooftop', 'F3', 'F2', 'F1', 'G', 'B1'].map(f => (
            <button
              key={f}
              onClick={() => setSelectedFloor(f)}
              className={`w-full px-4 py-2 text-sm rounded mb-1 transition-colors text-left ${selectedFloor === f
                ? 'bg-primary-teal text-white'
                : 'hover:bg-primary-teal/20'
                }`}
            >
              {f}
            </button>
          ))}
        </div>

        {/* Dashboard */}
        <div className="absolute right-6 top-6 w-80 glass-effect rounded-lg p-4 z-10 max-h-[calc(100vh-120px)] overflow-y-auto">
          {/* Energy */}
          <div className="bg-bg-dark/50 rounded-lg p-4 border border-primary-teal/30 mb-4">
            <div className="flex items-center gap-2 mb-3">
              <Zap className="w-5 h-5 text-primary-teal" />
              <h3 className="font-bold">Energy Usage</h3>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-4xl font-bold">{totalPower.toFixed(1)}</span>
              <span className="text-sm text-gray-400">kW</span>
            </div>
            <div className="grid grid-cols-2 gap-2 mt-3">
              <div>
                <p className="text-sm font-bold">{todayEnergy.toFixed(0).replace(/\B(?=(\d{3})+(?!\d))/g, ',')} kWh</p>
                <p className="text-xs text-gray-400">Today</p>
              </div>
              <div>
                <p className="text-sm font-bold">฿{energyCost.toFixed(0).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}</p>
                <p className="text-xs text-gray-400">Cost</p>
              </div>
            </div>
            <div className="mt-3 space-y-1 text-xs">
              <div className="flex justify-between">
                <span className="text-gray-400">Chillers</span>
                <span className="font-mono">{powerByCategory.chillers.toFixed(1)} kW</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">AHU/PAU</span>
                <span className="font-mono">{powerByCategory.ahu_pau.toFixed(1)} kW</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Cooling Towers</span>
                <span className="font-mono">{powerByCategory.cooling_towers.toFixed(1)} kW</span>
              </div>
            </div>
          </div>

          {/* System Status */}
          <div className="bg-bg-dark/50 rounded-lg p-4 border border-white/10 mb-4">
            <div className="flex items-center gap-2 mb-3">
              <Activity className="w-5 h-5 text-status-normal" />
              <h3 className="font-bold">System Status</h3>
            </div>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-sm text-gray-400">Uptime</span>
                <span className="text-sm font-bold text-status-normal">99.8%</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-gray-400">Active Devices</span>
                <span className="text-sm font-bold">{activeCount}/{equipmentList.length}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-gray-400">Avg. COP</span>
                <span className="text-sm font-bold text-primary-teal">5.8</span>
              </div>
            </div>
          </div>

          {/* Alerts */}
          <div className="bg-bg-dark/50 rounded-lg p-4 border border-status-warning/30">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-5 h-5 text-status-warning" />
                <h3 className="font-bold">Active Alerts</h3>
              </div>
              <span className="text-sm font-bold text-status-warning">3</span>
            </div>
            <div className="space-y-2">
              <div className="p-3 rounded bg-status-critical/10 border border-status-critical/50">
                <p className="text-sm font-bold text-status-critical">PAU-F3 Offline</p>
                <p className="text-xs text-gray-400 mt-1">Fresh air unit requires attention</p>
                <p className="text-xs text-gray-500 mt-1">F3 • 08:15</p>
              </div>
              <div className="p-3 rounded bg-status-warning/10 border border-status-warning/50">
                <p className="text-sm font-bold">Chiller #3 High Load</p>
                <p className="text-xs text-gray-400 mt-1">Running at 92% capacity</p>
                <p className="text-xs text-gray-500 mt-1">B1 • 08:22</p>
              </div>
              <div className="p-3 rounded bg-status-warning/10 border border-status-warning/50">
                <p className="text-sm font-bold">AHU-F2 Filter</p>
                <p className="text-xs text-gray-400 mt-1">Filter replacement needed</p>
                <p className="text-xs text-gray-500 mt-1">F2 • 08:30</p>
              </div>
            </div>
          </div>
        </div>

        {/* Info Panel */}
        {selectedEquip && (
          <div className="absolute right-0 top-16 bottom-0 w-96 glass-effect border-l border-white/10 z-30 flex flex-col">
            <div className="p-4 border-b border-white/10 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold">{selectedEquip.name}</h2>
                <p className="text-xs text-gray-400">{equipmentTypeLabels[selectedEquip.type]} • {selectedEquip.floor}</p>
              </div>
              <button onClick={() => setSelectedEquip(null)} className="p-2 hover:bg-white/10 rounded">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {/* Status */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className={`w-3 h-3 rounded-full ${selectedEquip.status === 'online' ? 'bg-status-normal animate-pulse' :
                    selectedEquip.status === 'warning' ? 'bg-status-warning animate-pulse' : 'bg-status-critical'
                    }`} />
                  <span className="capitalize">{selectedEquip.status}</span>
                </div>
                {/* ON/OFF Toggle */}
                <button
                  onClick={() => {
                    toggleEquipment(selectedEquip.id);
                    // Update selected equipment state with new values
                    const updated = getEquipmentById(selectedEquip.id);
                    if (updated) {
                      setSelectedEquip({
                        ...selectedEquip,
                        isOn: !selectedEquip.isOn,
                        power: updated.power,
                      });
                    }
                  }}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-lg font-medium transition-all ${selectedEquip.isOn
                    ? 'bg-status-normal/20 text-status-normal border border-status-normal/50 hover:bg-status-normal/30'
                    : 'bg-gray-500/20 text-gray-400 border border-gray-500/50 hover:bg-gray-500/30'
                    }`}
                >
                  <Power className="w-4 h-4" />
                  <span>{selectedEquip.isOn ? 'ON' : 'OFF'}</span>
                </button>
              </div>

              {/* Current Power */}
              <div className="bg-bg-dark/50 rounded-lg p-3 border border-primary-teal/30">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Zap className={`w-4 h-4 ${selectedEquip.isOn ? 'text-yellow-400' : 'text-gray-500'}`} />
                    <span className="text-sm text-gray-400">Current Power</span>
                  </div>
                  <span className={`text-lg font-bold ${selectedEquip.isOn ? 'text-primary-teal' : 'text-gray-500'}`}>
                    {selectedEquip.power?.toFixed(1) || '0.0'} kW
                  </span>
                </div>
              </div>

              {/* Chiller Details */}
              {selectedEquip.type === 'chiller' && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="bg-bg-dark/50 rounded-lg p-3 border border-white/10">
                      <div className="flex items-center gap-2 mb-2">
                        <Snowflake className="w-4 h-4 text-blue-400" />
                        <span className="text-xs text-gray-400">CHWST</span>
                      </div>
                      <p className="text-2xl font-bold">{selectedEquip.chwst?.toFixed(1)}°C</p>
                      <p className="text-xs text-gray-400">Supply Temp</p>
                    </div>
                    <div className="bg-bg-dark/50 rounded-lg p-3 border border-white/10">
                      <div className="flex items-center gap-2 mb-2">
                        <Thermometer className="w-4 h-4 text-red-400" />
                        <span className="text-xs text-gray-400">CHWRT</span>
                      </div>
                      <p className="text-2xl font-bold">{selectedEquip.chwrt?.toFixed(1)}°C</p>
                      <p className="text-xs text-gray-400">Return Temp</p>
                    </div>
                    <div className="bg-bg-dark/50 rounded-lg p-3 border border-white/10">
                      <div className="flex items-center gap-2 mb-2">
                        <Zap className="w-4 h-4 text-yellow-400" />
                        <span className="text-xs text-gray-400">Power</span>
                      </div>
                      <p className="text-2xl font-bold">{selectedEquip.power?.toFixed(1)}</p>
                      <p className="text-xs text-gray-400">kW</p>
                    </div>
                    <div className="bg-bg-dark/50 rounded-lg p-3 border border-white/10">
                      <div className="flex items-center gap-2 mb-2">
                        <Gauge className="w-4 h-4 text-green-400" />
                        <span className="text-xs text-gray-400">COP</span>
                      </div>
                      <p className="text-2xl font-bold">{selectedEquip.cop?.toFixed(1)}</p>
                      <p className="text-xs text-gray-400">Efficiency</p>
                    </div>
                  </div>
                  <div className="bg-bg-dark/50 rounded-lg p-3 border border-white/10">
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-sm text-gray-400">Load</span>
                      <span className="text-sm font-bold">{selectedEquip.load?.toFixed(1)}%</span>
                    </div>
                    <div className="h-3 bg-bg-dark rounded-full overflow-hidden">
                      <div
                        className={`h-full transition-all ${selectedEquip.load && selectedEquip.load > 85 ? 'bg-status-warning' : 'bg-primary-teal'}`}
                        style={{ width: `${selectedEquip.load}%` }}
                      />
                    </div>
                    <p className="text-xs text-gray-500 mt-1">Capacity: {selectedEquip.capacity} RT</p>
                  </div>
                </>
              )}

              {/* Cooling Tower Details */}
              {selectedEquip.type === 'cooling_tower' && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="bg-bg-dark/50 rounded-lg p-3 border border-white/10">
                      <div className="flex items-center gap-2 mb-2">
                        <Thermometer className="w-4 h-4 text-red-400" />
                        <span className="text-xs text-gray-400">Water In</span>
                      </div>
                      <p className="text-2xl font-bold">{selectedEquip.waterTempIn?.toFixed(1)}°C</p>
                    </div>
                    <div className="bg-bg-dark/50 rounded-lg p-3 border border-white/10">
                      <div className="flex items-center gap-2 mb-2">
                        <Snowflake className="w-4 h-4 text-blue-400" />
                        <span className="text-xs text-gray-400">Water Out</span>
                      </div>
                      <p className="text-2xl font-bold">{selectedEquip.waterTempOut?.toFixed(1)}°C</p>
                    </div>
                  </div>
                  <div className="bg-bg-dark/50 rounded-lg p-3 border border-white/10">
                    <div className="flex items-center gap-2 mb-2">
                      <Fan className="w-4 h-4 text-primary-teal" />
                      <span className="text-sm text-gray-400">Fan Speed</span>
                    </div>
                    <div className="flex items-baseline gap-2">
                      <span className="text-3xl font-bold">{selectedEquip.fanSpeed?.toFixed(0)}</span>
                      <span className="text-sm text-gray-400">%</span>
                    </div>
                  </div>
                  <div className="bg-bg-dark/50 rounded-lg p-3 border border-white/10">
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-400">Power</span>
                      <span className="font-bold">{selectedEquip.power?.toFixed(1)} kW</span>
                    </div>
                  </div>
                </>
              )}

              {/* AHU Details */}
              {selectedEquip.type === 'ahu' && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="bg-bg-dark/50 rounded-lg p-3 border border-white/10">
                      <div className="flex items-center gap-2 mb-2">
                        <Snowflake className="w-4 h-4 text-blue-400" />
                        <span className="text-xs text-gray-400">SAT</span>
                      </div>
                      <p className="text-2xl font-bold">{selectedEquip.sat?.toFixed(1)}°C</p>
                      <p className="text-xs text-gray-400">Supply Air</p>
                    </div>
                    <div className="bg-bg-dark/50 rounded-lg p-3 border border-white/10">
                      <div className="flex items-center gap-2 mb-2">
                        <Thermometer className="w-4 h-4 text-orange-400" />
                        <span className="text-xs text-gray-400">RAT</span>
                      </div>
                      <p className="text-2xl font-bold">{selectedEquip.rat?.toFixed(1)}°C</p>
                      <p className="text-xs text-gray-400">Return Air</p>
                    </div>
                  </div>
                  <div className="bg-bg-dark/50 rounded-lg p-3 border border-white/10">
                    <div className="flex items-center gap-2 mb-2">
                      <Wind className="w-4 h-4 text-primary-teal" />
                      <span className="text-sm text-gray-400">Airflow</span>
                    </div>
                    <p className="text-2xl font-bold">{selectedEquip.airflow?.toFixed(0)} <span className="text-sm text-gray-400">CFM</span></p>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="bg-bg-dark/50 rounded-lg p-3 border border-white/10">
                      <span className="text-xs text-gray-400">Fan Speed</span>
                      <p className="text-xl font-bold">{selectedEquip.fanSpeed?.toFixed(0)}%</p>
                    </div>
                    <div className="bg-bg-dark/50 rounded-lg p-3 border border-white/10">
                      <span className="text-xs text-gray-400">Power</span>
                      <p className="text-xl font-bold">{selectedEquip.power?.toFixed(1)} kW</p>
                    </div>
                  </div>
                  <div className="bg-bg-dark/50 rounded-lg p-3 border border-white/10">
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-sm text-gray-400">Filter Status</span>
                      <span className={`text-sm font-bold ${selectedEquip.filterStatus && selectedEquip.filterStatus < 80 ? 'text-status-warning' : 'text-status-normal'}`}>
                        {selectedEquip.filterStatus?.toFixed(0)}%
                      </span>
                    </div>
                    <div className="h-2 bg-bg-dark rounded-full overflow-hidden">
                      <div
                        className={`h-full ${selectedEquip.filterStatus && selectedEquip.filterStatus < 80 ? 'bg-status-warning' : 'bg-status-normal'}`}
                        style={{ width: `${selectedEquip.filterStatus}%` }}
                      />
                    </div>
                  </div>
                </>
              )}

              {/* PAU Details */}
              {selectedEquip.type === 'pau' && (
                <>
                  <div className="bg-bg-dark/50 rounded-lg p-3 border border-white/10">
                    <div className="flex items-center gap-2 mb-2">
                      <Wind className="w-4 h-4 text-green-400" />
                      <span className="text-sm text-gray-400">Fresh Air Flow</span>
                    </div>
                    <p className="text-3xl font-bold">{selectedEquip.freshAirFlow?.toFixed(0)} <span className="text-sm text-gray-400">CFM</span></p>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="bg-bg-dark/50 rounded-lg p-3 border border-white/10">
                      <span className="text-xs text-gray-400">CO₂ Level</span>
                      <p className={`text-xl font-bold ${selectedEquip.co2Level && selectedEquip.co2Level > 500 ? 'text-status-warning' : 'text-status-normal'}`}>
                        {selectedEquip.co2Level?.toFixed(0)} ppm
                      </p>
                    </div>
                    <div className="bg-bg-dark/50 rounded-lg p-3 border border-white/10">
                      <span className="text-xs text-gray-400">Humidity</span>
                      <p className="text-xl font-bold">{selectedEquip.humidity?.toFixed(0)}%</p>
                    </div>
                  </div>
                  <div className="bg-bg-dark/50 rounded-lg p-3 border border-white/10">
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-400">Power</span>
                      <span className="font-bold">{selectedEquip.power?.toFixed(1)} kW</span>
                    </div>
                  </div>
                </>
              )}

              {/* Exhaust Fan Details */}
              {selectedEquip.type === 'exhaust' && (
                <>
                  <div className="bg-bg-dark/50 rounded-lg p-3 border border-white/10">
                    <div className="flex items-center gap-2 mb-2">
                      <Fan className="w-4 h-4 text-orange-400" />
                      <span className="text-sm text-gray-400">Exhaust Airflow</span>
                    </div>
                    <p className="text-3xl font-bold">{selectedEquip.airflow?.toFixed(0)} <span className="text-sm text-gray-400">CFM</span></p>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="bg-bg-dark/50 rounded-lg p-3 border border-white/10">
                      <span className="text-xs text-gray-400">Fan Speed</span>
                      <p className="text-xl font-bold">{selectedEquip.fanSpeed?.toFixed(0)}%</p>
                    </div>
                    <div className="bg-bg-dark/50 rounded-lg p-3 border border-white/10">
                      <span className="text-xs text-gray-400">Power</span>
                      <p className="text-xl font-bold">{selectedEquip.power?.toFixed(1)} kW</p>
                    </div>
                  </div>
                </>
              )}

              {/* Elevator Details */}
              {selectedEquip.type === 'elevator' && (
                <div className="bg-bg-dark/50 rounded-lg p-4 border border-white/10 text-center">
                  <p className="text-4xl font-bold mb-2">Floor {selectedEquip.currentFloor}</p>
                  <p className="text-lg font-medium text-primary-teal">
                    {selectedEquip.direction === 'up' ? '↑ Going Up' : '↓ Going Down'}
                  </p>
                  <p className="text-sm text-gray-400 mt-2">Occupancy: {selectedEquip.occupancy}/8 persons</p>
                </div>
              )}

              {/* Water Tank Details */}
              {selectedEquip.type === 'water' && (
                <>
                  <div className="bg-bg-dark/50 rounded-lg p-4 border border-white/10">
                    <div className="flex items-center gap-2 mb-3">
                      <Droplet className="w-5 h-5 text-primary-teal" />
                      <span className="text-sm text-gray-400">Tank Level</span>
                    </div>
                    <div className="relative h-32 bg-bg-dark rounded-lg overflow-hidden">
                      <div
                        className="absolute bottom-0 left-0 right-0 bg-primary-teal transition-all"
                        style={{ height: `${selectedEquip.level}%` }}
                      />
                      <div className="absolute inset-0 flex items-center justify-center">
                        <p className="text-3xl font-bold z-10">{selectedEquip.level?.toFixed(1)}%</p>
                      </div>
                    </div>
                  </div>
                  <div className="bg-bg-dark/50 rounded-lg p-3 border border-white/10">
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-400">Pump Status</span>
                      <span className={`text-sm font-bold ${selectedEquip.pumpStatus === 'running' ? 'text-status-normal' : 'text-gray-400'}`}>
                        {selectedEquip.pumpStatus?.toUpperCase()}
                      </span>
                    </div>
                  </div>
                  <button className="w-full py-3 bg-primary-teal hover:bg-primary-teal/80 rounded-lg font-medium">
                    Activate Pump #2
                  </button>
                </>
              )}

              {/* Legacy HVAC (if any) */}
              {selectedEquip.type === 'hvac' && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="bg-bg-dark/50 rounded-lg p-3 border border-white/10">
                      <div className="flex items-center gap-2 mb-2">
                        <Thermometer className="w-4 h-4 text-primary-teal" />
                        <span className="text-xs text-gray-400">Temperature</span>
                      </div>
                      <p className="text-2xl font-bold">{selectedEquip.temp?.toFixed(1)}°C</p>
                      <p className="text-xs text-gray-400">Set: {selectedEquip.setPoint}°C</p>
                    </div>
                    <div className="bg-bg-dark/50 rounded-lg p-3 border border-white/10">
                      <div className="flex items-center gap-2 mb-2">
                        <Zap className="w-4 h-4 text-primary-teal" />
                        <span className="text-xs text-gray-400">Power</span>
                      </div>
                      <p className="text-2xl font-bold">{selectedEquip.power?.toFixed(1)} kW</p>
                    </div>
                  </div>

                  {!showControl ? (
                    <button
                      onClick={() => setShowControl(true)}
                      className="w-full py-3 bg-primary-teal hover:bg-primary-teal/80 rounded-lg font-medium transition-colors"
                    >
                      Control Panel
                    </button>
                  ) : (
                    <div className="bg-bg-dark border border-primary-teal rounded-lg p-4 space-y-4">
                      <h3 className="font-bold text-lg text-primary-teal">Control Panel</h3>
                      <div>
                        <label className="text-sm text-gray-400 block mb-2">
                          Set Point: {controlTemp}°C
                        </label>
                        <input
                          type="range"
                          min="18"
                          max="30"
                          step="0.5"
                          value={controlTemp}
                          onChange={(e) => setControlTemp(parseFloat(e.target.value))}
                          className="w-full"
                        />
                        <div className="flex justify-between text-xs text-gray-500 mt-1">
                          <span>18°C</span>
                          <span>30°C</span>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => setShowControl(false)}
                          className="flex-1 py-2 bg-white/10 hover:bg-white/20 rounded transition-colors"
                        >
                          Cancel
                        </button>
                        <button
                          onClick={handleApplyControl}
                          className="flex-1 py-2 bg-primary-teal hover:bg-primary-teal/80 rounded font-medium transition-colors"
                        >
                          Apply
                        </button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        )}

        {/* Legend */}
        <div className="absolute left-6 bottom-20 glass-effect rounded-lg p-3 z-10">
          <div className="text-xs font-bold text-primary-teal mb-2">EQUIPMENT</div>
          <div className="space-y-1 text-xs">
            <div className="flex items-center gap-2"><div className="w-3 h-3 rounded bg-blue-500" /><span>Chiller</span></div>
            <div className="flex items-center gap-2"><div className="w-3 h-3 rounded bg-purple-500" /><span>Cooling Tower</span></div>
            <div className="flex items-center gap-2"><div className="w-3 h-3 rounded bg-cyan-500" /><span>AHU</span></div>
            <div className="flex items-center gap-2"><div className="w-3 h-3 rounded bg-green-500" /><span>PAU</span></div>
            <div className="flex items-center gap-2"><div className="w-3 h-3 rounded bg-orange-500" /><span>Exhaust</span></div>
            <div className="flex items-center gap-2"><div className="w-3 h-3 rounded bg-indigo-500" /><span>Elevator</span></div>
            <div className="flex items-center gap-2"><div className="w-3 h-3 rounded bg-sky-500" /><span>Water Tank</span></div>
          </div>
        </div>

        {/* Instruction */}
        <div className="absolute bottom-6 left-1/2 transform -translate-x-1/2 glass-effect rounded-lg px-6 py-3 z-10">
          <p className="text-sm">
            <span className="text-primary-teal font-bold">Click</span> on equipment to view details & control
          </p>
        </div>

        {/* Watermark */}
        <div className="absolute bottom-6 right-6 text-xs text-gray-500 z-10 text-right">
          <p className="font-bold">Smart Building Platform Demo</p>
          <p>For Siam Piwat Presentation</p>
           <p>@2026 ANON DECHPALA</p>
        </div>
      </div>
    </main>
  );
}
