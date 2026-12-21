export class AppointmentClass {
    id?: string;
    name:string="";
    age:number | null=null;
    blood:string="";
    symptoms:string="";
    phoneNumber:string="";
    dosageInstructions:string="";
    fees:number | null=null;
    urgency:string="";
    appointmentStatus:string="scheduled";
    doctorId:string="";
    doctorName:string="";
    patientId:string="";
    patientUsername?:string;
    patientName:string="";
    appointmentDate:string="";
    appointmentToken:number | null=null;
}

export function calculateConvenienceFee(fee: number | null): number {
    return Math.round((Math.max(0, fee ?? 0) * 0.03 + Number.EPSILON) * 100) / 100;
}

export function calculateAppointmentTotal(fee: number | null): number {
    const doctorFee = Math.max(0, fee ?? 0);
    return Math.round((doctorFee + calculateConvenienceFee(doctorFee)) * 100) / 100;
}
