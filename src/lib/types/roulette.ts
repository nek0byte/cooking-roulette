export interface WeightedItem {
  recipeId: string;
  weight: number;
}

export interface CreatePoolInput {
  name: string;
  description?: string;
  recipeIds?: string[];
}

export interface AddRecipeToPoolInput {
  poolId: string;
  recipeId: string;
  weight?: number;
}

export interface RemoveRecipeFromPoolInput {
  poolId: string;
  recipeId: string;
}

export interface UpdateRecipeWeightInput {
  poolId: string;
  recipeId: string;
  weight: number;
}

export interface DeletePoolInput {
  poolId: string;
}

export interface SpinPoolInput {
  poolId: string;
}

export interface TogglePoolPublicInput {
  poolId: string;
  isPublic: boolean;
}

export interface CloneSharedPoolInput {
  shareCode: string;
}

export interface ImportPoolFromJsonInput {
  rawJson: string;
}

export interface SpinResult {
  spinId: string;
  poolId: string;
  recipeId: string;
  recipeTitle?: string;
  selectedAt: Date;
}

export interface ActionSuccess<T> {
  success: true;
  data: T;
}

export interface ActionError {
  success: false;
  error: string;
}

export type ActionResponse<T> = ActionSuccess<T> | ActionError;
