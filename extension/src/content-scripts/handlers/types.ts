export interface CvContactData {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  linkedin?: string;
  github?: string;
  website?: string;
  location?: string;
  currentTitle?: string;
}

export interface FormFillingResult {
  filled: number;
  total: number;
  needsManual: string[];
}

export interface PlatformHandler {
  name: string;
  matches(url: string, doc: Document): boolean;
  fillApplication(cvData: CvContactData, pdfBlob?: ArrayBuffer): Promise<FormFillingResult>;
  submit(): Promise<{ success: boolean }>;
}

export interface ExtractedField {
  selector: string;
  label: string;
  fieldType: "text" | "email" | "tel" | "url" | "file" | "select" | "textarea" | "radio" | "checkbox";
  name?: string;
  placeholder?: string;
  options?: string[];
  required?: boolean;
}
