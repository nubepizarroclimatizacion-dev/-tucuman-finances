'use server';
import { categorizeTransaction } from '@/ai/flows/categorize-transaction';
import { z } from 'zod';

const availableCategories = [
  'Alimentos', 'Transporte', 'Vivienda', 'Suscripciones', 'Entretenimiento', 
  'Salud', 'Educación', 'Ropa y Accesorios', 'Regalos y Donaciones', 'Otros'
];

const actionInput = z.object({
  description: z.string().min(3, 'La descripción es muy corta.'),
});

type CategorizationResult = {
  category?: string;
  reason?: string;
  error?: string;
}

export async function getCategorization(
  formData: FormData
): Promise<CategorizationResult> {
  const description = formData.get('description');
  
  const validation = actionInput.safeParse({ description });
  if (!validation.success) {
    return { error: validation.error.errors[0].message };
  }

  try {
    const result = await categorizeTransaction({
      transactionDescription: validation.data.description,
      availableCategories: availableCategories,
    });
    return result;
  } catch (error) {
    console.error('Error categorizing transaction:', error);
    return { error: 'No se pudo categorizar la transacción. Intente de nuevo.' };
  }
}
