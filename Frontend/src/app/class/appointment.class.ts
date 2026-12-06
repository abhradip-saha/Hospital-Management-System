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
