export enum ReceiptType {
  COMBUSTIVEL = 'Combustível',
  TRANSPORTE = 'Transporte',
  SERVICOS = 'Serviços',
  MATERIAIS = 'Materiais',
  LOGISTICA = 'Logística',
  OUTROS = 'Outros'
}

export enum TransactionType {
  ENTRADA = 'Entrada', // Money coming in (Em caixa)
  SAIDA = 'Saída'      // Money going out (A pagar)
}

export enum Status {
  PAGO = 'Pago',
  PENDENTE = 'Pendente'
}

export type UserRole = 'admin' | 'guest';

export interface Receipt {
  id: string;
  date: string; // ISO format YYYY-MM-DD
  person: string;
  purchaseLocation?: string; // New field: Local da Compra / Empresa
  description: string;
  amount: number;
  providedAmount?: number; // Valor disponibilizado pela empresa
  category: ReceiptType;
  transactionType: TransactionType;
  status: Status;
  attachmentName?: string;
  attachmentData?: string; // Base64 string
  missingDoc?: boolean; // Novo campo: Falta Nota/Recibo
}

export interface Employee {
  id: string;
  name: string;
}

export interface ReceiptStats {
  totalInBox: number; // Total Paid Entries
  totalToPay: number; // Total Pending Exits
  totalExpenses: number; // Total Exits (Paid + Pending)
  byPerson: Record<string, number>;
  byCategory: Record<string, number>;
}

// Novos tipos para Folha de Ponto
export interface TimesheetEntry {
  date: string; // YYYY-MM-DD
  hours: number;
  location: string;
}

export interface Timesheet {
  id: string; // Composite: employeeName_monthYear
  employeeName: string;
  referenceMonth: string; // YYYY-MM
  entries: TimesheetEntry[];
  totalHours: number;
  attachmentName?: string; // Novo campo: Nome do anexo da folha
  attachmentData?: string; // Novo campo: Dados do anexo (Base64)
}