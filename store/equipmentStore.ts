'use client';

import { create } from 'zustand';

// Equipment types
export type EquipmentStatus = 'online' | 'warning' | 'critical';
export type EquipmentType = 'hvac' | 'chiller' | 'ahu' | 'pau' | 'exhaust' | 'cooling_tower' | 'elevator' | 'water';

export type Equipment = {
    id: string;
    name: string;
    type: EquipmentType;
    position: [number, number, number];
    status: EquipmentStatus;
    isOn: boolean;
    power: number; // Current power consumption in kW
    basePower: number; // Base power when ON
};

// Power consumption by equipment type (kW)
const getBasePower = (type: EquipmentType): number => {
    switch (type) {
        case 'chiller': return 300; // 280-320 kW
        case 'cooling_tower': return 17.5; // 15-20 kW
        case 'ahu': return 6.5; // 5-8 kW
        case 'pau': return 2.5; // 2-3 kW
        case 'exhaust': return 2; // 1.5-2.5 kW
        case 'elevator': return 3; // 2-5 kW (always some standby)
        case 'water': return 0.5; // Minimal pump power
        default: return 3;
    }
};

// Deterministic initial power to keep SSR/client in sync
const getInitialPower = (basePower: number, isOn: boolean, type: EquipmentType): number => {
    if (!isOn) {
        if (type === 'elevator') return 0.5;
        if (type === 'water') return 0.2;
        return 0;
    }
    return basePower;
};

// Calculate power with realistic fluctuation
const calculatePower = (basePower: number, isOn: boolean, type: EquipmentType): number => {
    if (!isOn) {
        // Standby power for elevators and some equipment
        if (type === 'elevator') return 0.5;
        if (type === 'water') return 0.2;
        return 0;
    }
    // Add realistic fluctuation (±10%)
    const fluctuation = (Math.random() - 0.5) * 0.2 * basePower;
    return Math.max(0, basePower + fluctuation);
};

// Initial equipment data
const createInitialEquipment = (): Equipment[] => {
    const equipment: Equipment[] = [
        // Chillers - B1 (Basement) - Large power consumers
        { id: 'ch1', name: 'Chiller #1', type: 'chiller', position: [-2, -0.5, -2], status: 'online', isOn: true, power: 0, basePower: getBasePower('chiller') },
        { id: 'ch2', name: 'Chiller #2', type: 'chiller', position: [0, -0.5, -2], status: 'online', isOn: true, power: 0, basePower: getBasePower('chiller') },
        { id: 'ch3', name: 'Chiller #3', type: 'chiller', position: [2, -0.5, -2], status: 'warning', isOn: true, power: 0, basePower: getBasePower('chiller') },

        // Cooling Tower - Rooftop
        { id: 'ct1', name: 'Cooling Tower #1', type: 'cooling_tower', position: [-1.5, 4.5, -2], status: 'online', isOn: true, power: 0, basePower: getBasePower('cooling_tower') },
        { id: 'ct2', name: 'Cooling Tower #2', type: 'cooling_tower', position: [1.5, 4.5, -2], status: 'online', isOn: true, power: 0, basePower: getBasePower('cooling_tower') },

        // AHU - Each floor
        { id: 'ahu-g', name: 'AHU-G', type: 'ahu', position: [-2.5, 0.5, 2.5], status: 'online', isOn: true, power: 0, basePower: getBasePower('ahu') },
        { id: 'ahu-f1', name: 'AHU-F1', type: 'ahu', position: [-2.5, 1.5, 2.5], status: 'online', isOn: true, power: 0, basePower: getBasePower('ahu') },
        { id: 'ahu-f2', name: 'AHU-F2', type: 'ahu', position: [-2.5, 2.5, 2.5], status: 'warning', isOn: true, power: 0, basePower: getBasePower('ahu') },
        { id: 'ahu-f3', name: 'AHU-F3', type: 'ahu', position: [-2.5, 3.5, 2.5], status: 'online', isOn: true, power: 0, basePower: getBasePower('ahu') },

        // PAU - Each floor (PAU-F3 is critical = OFF)
        { id: 'pau-g', name: 'PAU-G', type: 'pau', position: [2.5, 0.5, 2.5], status: 'online', isOn: true, power: 0, basePower: getBasePower('pau') },
        { id: 'pau-f1', name: 'PAU-F1', type: 'pau', position: [2.5, 1.5, 2.5], status: 'online', isOn: true, power: 0, basePower: getBasePower('pau') },
        { id: 'pau-f2', name: 'PAU-F2', type: 'pau', position: [2.5, 2.5, 2.5], status: 'online', isOn: true, power: 0, basePower: getBasePower('pau') },
        { id: 'pau-f3', name: 'PAU-F3', type: 'pau', position: [2.5, 3.5, 2.5], status: 'critical', isOn: false, power: 0, basePower: getBasePower('pau') }, // Critical = OFF

        // Exhaust Fans - Each floor
        { id: 'ex-g', name: 'Exhaust-G', type: 'exhaust', position: [2.5, 0.5, -2.5], status: 'online', isOn: true, power: 0, basePower: getBasePower('exhaust') },
        { id: 'ex-f1', name: 'Exhaust-F1', type: 'exhaust', position: [2.5, 1.5, -2.5], status: 'online', isOn: true, power: 0, basePower: getBasePower('exhaust') },
        { id: 'ex-f2', name: 'Exhaust-F2', type: 'exhaust', position: [2.5, 2.5, -2.5], status: 'online', isOn: true, power: 0, basePower: getBasePower('exhaust') },
        { id: 'ex-f3', name: 'Exhaust-F3', type: 'exhaust', position: [2.5, 3.5, -2.5], status: 'online', isOn: true, power: 0, basePower: getBasePower('exhaust') },

        // Elevators
        { id: 'elv1', name: 'Elevator #1', type: 'elevator', position: [0, 0.5, 0], status: 'online', isOn: true, power: 0, basePower: getBasePower('elevator') },
        { id: 'elv2', name: 'Elevator #2', type: 'elevator', position: [0, 0.5, 1], status: 'online', isOn: true, power: 0, basePower: getBasePower('elevator') },

        // Water Tank
        { id: 'wt1', name: 'Water Tank B1', type: 'water', position: [-2.5, -0.5, 2], status: 'warning', isOn: true, power: 0, basePower: getBasePower('water') },
    ];

    // Initialize power values
    return equipment.map(eq => ({
        ...eq,
        power: getInitialPower(eq.basePower, eq.isOn, eq.type)
    }));
};

interface EquipmentStore {
    equipmentList: Equipment[];

    // Actions
    toggleEquipment: (id: string) => void;
    updateAllPower: () => void;
    getEquipmentById: (id: string) => Equipment | undefined;

    // Computed values
    getTotalPower: () => number;
    getActiveCount: () => number;
    getPowerByCategory: () => {
        chillers: number;
        ahu_pau: number;
        cooling_towers: number;
        others: number;
    };
    getTodayEnergy: () => number; // Estimated kWh
    getEnergyCost: () => number; // Thai Baht
}

export const useEquipmentStore = create<EquipmentStore>((set, get) => ({
    equipmentList: createInitialEquipment(),

    toggleEquipment: (id: string) => {
        set((state) => ({
            equipmentList: state.equipmentList.map((eq) => {
                if (eq.id === id) {
                    const newIsOn = !eq.isOn;
                    return {
                        ...eq,
                        isOn: newIsOn,
                        power: calculatePower(eq.basePower, newIsOn, eq.type),
                        // If turning on, change status from critical to warning
                        status: newIsOn && eq.status === 'critical' ? 'warning' : eq.status,
                    };
                }
                return eq;
            }),
        }));
    },

    updateAllPower: () => {
        set((state) => ({
            equipmentList: state.equipmentList.map((eq) => ({
                ...eq,
                power: calculatePower(eq.basePower, eq.isOn, eq.type),
            })),
        }));
    },

    getEquipmentById: (id: string) => {
        return get().equipmentList.find((eq) => eq.id === id);
    },

    getTotalPower: () => {
        return get().equipmentList.reduce((sum, eq) => sum + eq.power, 0);
    },

    getActiveCount: () => {
        return get().equipmentList.filter((eq) => eq.isOn).length;
    },

    getPowerByCategory: () => {
        const list = get().equipmentList;
        return {
            chillers: list.filter((eq) => eq.type === 'chiller').reduce((sum, eq) => sum + eq.power, 0),
            ahu_pau: list.filter((eq) => eq.type === 'ahu' || eq.type === 'pau').reduce((sum, eq) => sum + eq.power, 0),
            cooling_towers: list.filter((eq) => eq.type === 'cooling_tower').reduce((sum, eq) => sum + eq.power, 0),
            others: list.filter((eq) => !['chiller', 'ahu', 'pau', 'cooling_tower'].includes(eq.type)).reduce((sum, eq) => sum + eq.power, 0),
        };
    },

    getTodayEnergy: () => {
        // Simulate accumulated energy based on current power and hours elapsed
        const now = new Date();
        const hoursElapsed = now.getHours() + now.getMinutes() / 60;
        const avgPower = get().getTotalPower() * 0.85; // Assume 85% average load
        return avgPower * hoursElapsed;
    },

    getEnergyCost: () => {
        // Thai electricity rate: ~4.5 THB/kWh average
        return get().getTodayEnergy() * 4.5;
    },
}));

// Helper function to get floor from Y position
export const getFloorFromY = (y: number): string => {
    if (y > 4) return 'Rooftop';
    if (y > 3) return 'F3';
    if (y > 2) return 'F2';
    if (y > 1) return 'F1';
    if (y > 0) return 'G';
    return 'B1';
};
