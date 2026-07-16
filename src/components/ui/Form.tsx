'use client';

import { ReactNode, useState } from 'react';
import { z } from 'zod';

interface FormField {
  name: string;
  label: string;
  type?: 'text' | 'email' | 'number' | 'date' | 'select' | 'textarea';
  placeholder?: string;
  options?: { value: string; label: string }[];
  required?: boolean;
}

interface FormProps<T> {
  fields: FormField[];
  schema: z.ZodType<T>;
  initialData?: Partial<T>;
  onSubmit: (data: T) => Promise<void>;
  onCancel?: () => void;
  submitLabel?: string;
  children?: ReactNode;
}

export function Form<T>({
  fields,
  schema,
  initialData,
  onSubmit,
  onCancel,
  submitLabel = 'Guardar',
  children,
}: FormProps<T>) {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrors({});
    
    const formData = new FormData(e.currentTarget);
    const rawData: Record<string, unknown> = {};
    
    // First, include initialData fields (like tenantId, productId, etc.)
    if (initialData) {
      Object.entries(initialData).forEach(([key, value]) => {
        if (value !== undefined) {
          rawData[key] = value;
        }
      });
    }
    
    // Then override with form field values
    fields.forEach((field) => {
      const value = formData.get(field.name);
      if (field.type === 'number') {
        rawData[field.name] = value ? Number(value) : undefined;
      } else if (field.type === 'date') {
        rawData[field.name] = value ? new Date(value as string) : undefined;
      } else {
        rawData[field.name] = value || undefined;
      }
    });

    const result = schema.safeParse(rawData);
    
    if (!result.success) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of result.error.issues) {
        const field = issue.path[0] as string;
        fieldErrors[field] = issue.message;
      }
      setErrors(fieldErrors);
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit(result.data);
    } catch (error) {
      console.error('Error submitting form:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {fields.map((field) => {
        const error = errors[field.name];
        const value = initialData?.[field.name as keyof T] as string | number | undefined;
        
        return (
          <div key={field.name}>
            <label className="block text-sm font-medium text-[var(--text-secondary)]">
              {field.label}
              {field.required && <span className="text-[var(--status-danger)] ml-1">*</span>}
            </label>
            
            {field.type === 'select' ? (
              <select
                name={field.name}
                defaultValue={value as string || ''}
                className="mt-1 block w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-base)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-gold)] focus:outline-none focus:ring-1 focus:ring-[var(--accent-gold)]"
              >
                <option value="">Seleccionar...</option>
                {field.options?.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            ) : field.type === 'textarea' ? (
              <textarea
                name={field.name}
                defaultValue={value as string || ''}
                placeholder={field.placeholder}
                rows={3}
                className="mt-1 block w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-base)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-gold)] focus:outline-none focus:ring-1 focus:ring-[var(--accent-gold)]"
              />
            ) : (
              <input
                type={field.type || 'text'}
                name={field.name}
                defaultValue={value as string || ''}
                placeholder={field.placeholder}
                className="mt-1 block w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-base)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-gold)] focus:outline-none focus:ring-1 focus:ring-[var(--accent-gold)]"
              />
            )}
            
            {error && (
              <p className="mt-1 text-sm text-[var(--status-danger)]">{error}</p>
            )}
          </div>
        );
      })}
      
      {children}
      
      <div className="flex gap-3 pt-4">
        <button
          type="submit"
          disabled={isSubmitting}
          className="flex-1 bg-[var(--accent-primary)] text-[#0F1318] py-2 px-4 rounded-md hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed font-semibold"
        >
          {isSubmitting ? 'Guardando...' : submitLabel}
        </button>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 border border-[var(--border-subtle)] rounded-md text-[var(--text-secondary)] hover:bg-[var(--bg-card-hover)] hover:text-[var(--text-primary)]"
          >
            Cancelar
          </button>
        )}
      </div>
    </form>
  );
}
