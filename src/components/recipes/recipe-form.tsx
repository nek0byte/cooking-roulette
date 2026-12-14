"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { useForm, useFieldArray, useWatch, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import {
  ArrowUp,
  ArrowDown,
  ImagePlus,
  Loader2,
  Plus,
  Trash2,
  X,
  Globe,
  FileEdit,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import {
  CUISINE_OPTIONS,
  DIFFICULTY_OPTIONS,
  RECIPE_STATUS_OPTIONS,
  recipeFormSchema,
  validateImageFile,
  type RecipeFormInput,
  type RecipeFormValues,
  type RecipeInitialData,
} from "@/lib/types/recipe";
import {
  createRecipe,
  updateRecipe,
  deleteRecipe,
  publishRecipe,
} from "@/actions/recipes";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface RecipeFormProps {
  mode: "create" | "edit";
  initialData?: RecipeInitialData;
}

const DIFFICULTY_LABELS: Record<(typeof DIFFICULTY_OPTIONS)[number], string> = {
  easy: "Easy",
  medium: "Medium",
  hard: "Hard",
};

const STATUS_LABELS: Record<(typeof RECIPE_STATUS_OPTIONS)[number], string> = {
  draft: "Draft (private)",
  published: "Published (public catalog)",
};

export function RecipeForm({ mode, initialData }: RecipeFormProps) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [tagInput, setTagInput] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isTogglingPublish, setIsTogglingPublish] = useState(false);

  const cuisineChoices =
    initialData?.cuisine &&
    !(CUISINE_OPTIONS as readonly string[]).includes(initialData.cuisine)
      ? [initialData.cuisine, ...CUISINE_OPTIONS]
      : [...CUISINE_OPTIONS];

  const {
    register,
    control,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<RecipeFormInput, unknown, RecipeFormValues>({
    resolver: zodResolver(recipeFormSchema),
    defaultValues: {
      title: initialData?.title ?? "",
      description: initialData?.description ?? "",
      cuisine: initialData?.cuisine ?? "Italian",
      difficulty: initialData?.difficulty ?? "easy",
      prepTimeMin: initialData?.prepTimeMin ?? 15,
      cookTimeMin: initialData?.cookTimeMin ?? 20,
      servings: initialData?.servings ?? 4,
      calories: initialData?.calories ?? null,
      imageUrl: initialData?.imageUrl ?? "",
      tags: initialData?.tags ?? [],
      status: initialData?.status ?? "draft",
      ingredients:
        initialData?.ingredients && initialData.ingredients.length > 0
          ? initialData.ingredients.map((ing) => ({
              name: ing.name,
              quantity: ing.quantity ?? "",
              optional: ing.optional,
            }))
          : [{ name: "", quantity: "", optional: false }],
      instructions:
        initialData?.instructions && initialData.instructions.length > 0
          ? initialData.instructions
          : [""],
    },
  });

  const {
    fields: ingredientFields,
    append: appendIngredient,
    remove: removeIngredient,
  } = useFieldArray({
    control,
    name: "ingredients",
  });

  const instructions = useWatch({ control, name: "instructions" }) ?? [""];
  const tags = useWatch({ control, name: "tags" }) ?? [];
  const imageUrl = useWatch({ control, name: "imageUrl" }) ?? "";
  const currentStatus = useWatch({ control, name: "status" }) ?? "draft";

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadError(null);
    const validation = validateImageFile({ type: file.type, size: file.size });
    if (!validation.valid) {
      setUploadError(validation.error);
      toast.error(validation.error);
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    setIsUploading(true);
    try {
      const supabase = createClient();
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "-");
      const path = `recipes/${Date.now()}-${safeName}`;

      const { error } = await supabase.storage
        .from("recipe-images")
        .upload(path, file, { upsert: true });

      if (error) {
        setUploadError(error.message);
        toast.error(`Upload failed: ${error.message}`);
        return;
      }

      const { data } = supabase.storage
        .from("recipe-images")
        .getPublicUrl(path);

      setValue("imageUrl", data.publicUrl, {
        shouldValidate: true,
        shouldDirty: true,
      });
      toast.success("Image uploaded");
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to upload image";
      setUploadError(message);
      toast.error(message);
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  function handleAddTag() {
    const trimmed = tagInput.trim().toLowerCase();
    if (!trimmed) return;
    if (!tags.includes(trimmed)) {
      setValue("tags", [...tags, trimmed], {
        shouldValidate: true,
        shouldDirty: true,
      });
    }
    setTagInput("");
  }

  function handleRemoveTag(tagToRemove: string) {
    setValue(
      "tags",
      tags.filter((t) => t !== tagToRemove),
      { shouldValidate: true, shouldDirty: true }
    );
  }

  function handleStepChange(index: number, value: string) {
    const next = [...instructions];
    next[index] = value;
    setValue("instructions", next, { shouldValidate: true, shouldDirty: true });
  }

  function handleAddStep() {
    setValue("instructions", [...instructions, ""], { shouldDirty: true });
  }

  function handleRemoveStep(index: number) {
    if (instructions.length <= 1) return;
    setValue(
      "instructions",
      instructions.filter((_, i) => i !== index),
      { shouldValidate: true, shouldDirty: true }
    );
  }

  function handleMoveStep(index: number, direction: "up" | "down") {
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= instructions.length) return;
    const next = [...instructions];
    const temp = next[index];
    next[index] = next[targetIndex];
    next[targetIndex] = temp;
    setValue("instructions", next, { shouldValidate: true, shouldDirty: true });
  }

  async function onSubmit(values: RecipeFormValues) {
    setServerError(null);

    if (mode === "create") {
      const res = await createRecipe(values);
      if (!res.success) {
        setServerError(res.error);
        toast.error(res.error);
        return;
      }

      toast.success(
        values.status === "published"
          ? "Recipe published!"
          : "Recipe saved as draft"
      );
      if (values.status === "published") {
        router.push(`/recipes/${res.data.recipeId}`);
      } else {
        router.push(`/recipes/${res.data.recipeId}/edit`);
      }
      router.refresh();
      return;
    }

    if (!initialData?.id) return;

    const res = await updateRecipe(initialData.id, values);
    if (!res.success) {
      setServerError(res.error);
      toast.error(res.error);
      return;
    }

    toast.success("Recipe updated!");
    if (values.status === "published") {
      router.push(`/recipes/${initialData.id}`);
    } else {
      router.refresh();
    }
  }

  async function handleQuickPublishToggle() {
    if (mode !== "edit" || !initialData?.id) return;
    const nextStatus = currentStatus === "published" ? "draft" : "published";
    setIsTogglingPublish(true);
    const res = await publishRecipe(initialData.id, nextStatus);
    setIsTogglingPublish(false);

    if (!res.success) {
      toast.error(res.error);
      return;
    }

    setValue("status", res.data.status, { shouldDirty: false });
    toast.success(
      res.data.status === "published"
        ? "Recipe is now published!"
        : "Recipe reverted to draft"
    );
    router.refresh();
  }

  async function handleDelete() {
    if (mode !== "edit" || !initialData?.id) return;
    if (
      !window.confirm(
        `Delete "${initialData.title}"? This action cannot be undone.`
      )
    ) {
      return;
    }

    setIsDeleting(true);
    const res = await deleteRecipe(initialData.id);
    setIsDeleting(false);

    if (!res.success) {
      toast.error(res.error);
      return;
    }

    toast.success("Recipe deleted");
    router.push("/recipes");
    router.refresh();
  }

  const ingredientsArrayError =
    errors.ingredients?.message || errors.ingredients?.root?.message;
  const instructionsArrayError =
    errors.instructions?.message || errors.instructions?.root?.message;

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
      {mode === "edit" && initialData && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-4">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium">Current Status:</span>
            <Badge
              variant={currentStatus === "published" ? "default" : "secondary"}
              className="capitalize"
            >
              {currentStatus}
            </Badge>
          </div>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isTogglingPublish || isDeleting || isSubmitting}
              onClick={handleQuickPublishToggle}
              className="gap-1.5"
            >
              {currentStatus === "published" ? (
                <>
                  <FileEdit className="size-3.5" />
                  {isTogglingPublish ? "Updating..." : "Unpublish to Draft"}
                </>
              ) : (
                <>
                  <Globe className="size-3.5" />
                  {isTogglingPublish ? "Publishing..." : "Publish Now"}
                </>
              )}
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              disabled={isDeleting || isSubmitting || isTogglingPublish}
              onClick={handleDelete}
              className="gap-1.5"
            >
              <Trash2 className="size-3.5" />
              {isDeleting ? "Deleting..." : "Delete Recipe"}
            </Button>
          </div>
        </div>
      )}

      {serverError && (
        <div
          role="alert"
          className="rounded-lg border border-destructive/50 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          {serverError}
        </div>
      )}

      {/* Basic Details */}
      <Card>
        <CardHeader>
          <CardTitle>Recipe Details</CardTitle>
          <CardDescription>
            Core metadata, timing, and visibility for your recipe.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="title">Title</Label>
            <Input
              id="title"
              placeholder="e.g. Creamy Garlic Tuscan Salmon"
              aria-invalid={Boolean(errors.title)}
              {...register("title")}
            />
            {errors.title && (
              <p className="text-xs text-destructive">{errors.title.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              rows={3}
              placeholder="Describe the dish, flavors, and what makes it special..."
              aria-invalid={Boolean(errors.description)}
              {...register("description")}
            />
            {errors.description && (
              <p className="text-xs text-destructive">
                {errors.description.message}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="cuisine">Cuisine</Label>
              <Controller
                control={control}
                name="cuisine"
                render={({ field }) => (
                  <Select
                    value={field.value}
                    onValueChange={(val) => {
                      if (val) field.onChange(val);
                    }}
                  >
                    <SelectTrigger
                      id="cuisine"
                      className="w-full"
                      aria-invalid={Boolean(errors.cuisine)}
                    >
                      <SelectValue placeholder="Select cuisine" />
                    </SelectTrigger>
                    <SelectContent>
                      {cuisineChoices.map((cuisine) => (
                        <SelectItem key={cuisine} value={cuisine}>
                          {cuisine}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              {errors.cuisine && (
                <p className="text-xs text-destructive">
                  {errors.cuisine.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="difficulty">Difficulty</Label>
              <Controller
                control={control}
                name="difficulty"
                render={({ field }) => (
                  <Select
                    value={field.value}
                    items={DIFFICULTY_LABELS}
                    onValueChange={(val) => {
                      if (val) field.onChange(val);
                    }}
                  >
                    <SelectTrigger
                      id="difficulty"
                      className="w-full"
                      aria-invalid={Boolean(errors.difficulty)}
                    >
                      <SelectValue placeholder="Select difficulty" />
                    </SelectTrigger>
                    <SelectContent>
                      {DIFFICULTY_OPTIONS.map((diff) => (
                        <SelectItem key={diff} value={diff}>
                          {DIFFICULTY_LABELS[diff]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              {errors.difficulty && (
                <p className="text-xs text-destructive">
                  {errors.difficulty.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="status">Status</Label>
              <Controller
                control={control}
                name="status"
                render={({ field }) => (
                  <Select
                    value={field.value}
                    items={STATUS_LABELS}
                    onValueChange={(val) => {
                      if (val) field.onChange(val);
                    }}
                  >
                    <SelectTrigger
                      id="status"
                      className="w-full"
                      aria-invalid={Boolean(errors.status)}
                    >
                      <SelectValue placeholder="Select status" />
                    </SelectTrigger>
                    <SelectContent>
                      {RECIPE_STATUS_OPTIONS.map((statusOption) => (
                        <SelectItem key={statusOption} value={statusOption}>
                          {STATUS_LABELS[statusOption]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              {errors.status && (
                <p className="text-xs text-destructive">
                  {errors.status.message}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div className="space-y-1.5">
              <Label htmlFor="prepTimeMin">Prep (min)</Label>
              <Input
                id="prepTimeMin"
                type="number"
                min={0}
                max={1440}
                aria-invalid={Boolean(errors.prepTimeMin)}
                {...register("prepTimeMin", {
                  setValueAs: (v) =>
                    v === "" || v === null || v === undefined ? NaN : Number(v),
                })}
              />
              {errors.prepTimeMin && (
                <p className="text-xs text-destructive">
                  {errors.prepTimeMin.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="cookTimeMin">Cook (min)</Label>
              <Input
                id="cookTimeMin"
                type="number"
                min={0}
                max={1440}
                aria-invalid={Boolean(errors.cookTimeMin)}
                {...register("cookTimeMin", {
                  setValueAs: (v) =>
                    v === "" || v === null || v === undefined ? NaN : Number(v),
                })}
              />
              {errors.cookTimeMin && (
                <p className="text-xs text-destructive">
                  {errors.cookTimeMin.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="servings">Servings</Label>
              <Input
                id="servings"
                type="number"
                min={1}
                max={50}
                aria-invalid={Boolean(errors.servings)}
                {...register("servings", {
                  setValueAs: (v) =>
                    v === "" || v === null || v === undefined ? NaN : Number(v),
                })}
              />
              {errors.servings && (
                <p className="text-xs text-destructive">
                  {errors.servings.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="calories">Calories (optional)</Label>
              <Input
                id="calories"
                type="number"
                min={0}
                max={10000}
                placeholder="e.g. 450"
                aria-invalid={Boolean(errors.calories)}
                {...register("calories", {
                  setValueAs: (v) =>
                    v === "" || v === null || v === undefined
                      ? null
                      : Number(v),
                })}
              />
              {errors.calories && (
                <p className="text-xs text-destructive">
                  {errors.calories.message}
                </p>
              )}
            </div>
          </div>

          {/* Tags */}
          <div className="space-y-1.5">
            <Label htmlFor="tag-input">Tags</Label>
            <div className="flex gap-2">
              <Input
                id="tag-input"
                value={tagInput}
                placeholder="Add a tag (e.g. weeknight, vegetarian)"
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAddTag();
                  }
                }}
              />
              <Button type="button" variant="outline" onClick={handleAddTag}>
                Add
              </Button>
            </div>
            {tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {tags.map((tag) => (
                  <Badge
                    key={tag}
                    variant="secondary"
                    className="gap-1 pr-1.5"
                  >
                    <span>#{tag}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveTag(tag)}
                      aria-label={`Remove tag ${tag}`}
                      className="rounded-full p-0.5 hover:bg-muted-foreground/20"
                    >
                      <X className="size-3" />
                    </button>
                  </Badge>
                ))}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Image Upload & URL */}
      <Card>
        <CardHeader>
          <CardTitle>Recipe Image</CardTitle>
          <CardDescription>
            Upload a JPEG, PNG, or WebP image (max 5MB) or paste a public image
            URL.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleImageUpload}
              className="hidden"
              id="recipe-image-file"
            />
            <Button
              type="button"
              variant="outline"
              disabled={isUploading}
              onClick={() => fileInputRef.current?.click()}
              className="gap-2"
            >
              {isUploading ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <ImagePlus className="size-4" />
              )}
              {isUploading ? "Uploading..." : "Upload Image"}
            </Button>

            <div className="flex-1">
              <Input
                id="imageUrl"
                type="url"
                placeholder="https://... or upload an image"
                aria-invalid={Boolean(errors.imageUrl)}
                {...register("imageUrl")}
              />
            </div>

            {imageUrl && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() =>
                  setValue("imageUrl", "", {
                    shouldValidate: true,
                    shouldDirty: true,
                  })
                }
              >
                Clear
              </Button>
            )}
          </div>

          {uploadError && (
            <p className="text-xs text-destructive">{uploadError}</p>
          )}
          {errors.imageUrl && (
            <p className="text-xs text-destructive">
              {errors.imageUrl.message}
            </p>
          )}

          {imageUrl && !errors.imageUrl && (
            <div className="relative overflow-hidden rounded-lg border bg-muted/30 max-w-sm">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={imageUrl}
                alt="Recipe preview"
                className="h-44 w-full object-cover"
              />
            </div>
          )}
        </CardContent>
      </Card>

      {/* Ingredients */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2">
          <div>
            <CardTitle>Ingredients</CardTitle>
            <CardDescription>
              List each ingredient, its quantity, and whether it is optional.
            </CardDescription>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() =>
              appendIngredient({ name: "", quantity: "", optional: false })
            }
            className="gap-1.5"
          >
            <Plus className="size-3.5" />
            Add Ingredient
          </Button>
        </CardHeader>
        <CardContent className="space-y-3">
          {ingredientsArrayError && (
            <p className="text-xs text-destructive">{ingredientsArrayError}</p>
          )}

          {ingredientFields.map((field, index) => (
            <div
              key={field.id}
              className="grid grid-cols-1 gap-2 rounded-lg border p-3 sm:grid-cols-[1fr_180px_auto_auto] sm:items-start"
            >
              <div className="space-y-1">
                <Input
                  placeholder="Ingredient name (e.g. Garlic)"
                  aria-label={`Ingredient ${index + 1} name`}
                  aria-invalid={Boolean(errors.ingredients?.[index]?.name)}
                  {...register(`ingredients.${index}.name`)}
                />
                {errors.ingredients?.[index]?.name && (
                  <p className="text-xs text-destructive">
                    {errors.ingredients[index]?.name?.message}
                  </p>
                )}
              </div>

              <div className="space-y-1">
                <Input
                  placeholder="Quantity (e.g. 2 cloves)"
                  aria-label={`Ingredient ${index + 1} quantity`}
                  aria-invalid={Boolean(errors.ingredients?.[index]?.quantity)}
                  {...register(`ingredients.${index}.quantity`)}
                />
                {errors.ingredients?.[index]?.quantity && (
                  <p className="text-xs text-destructive">
                    {errors.ingredients[index]?.quantity?.message}
                  </p>
                )}
              </div>

              <label className="flex h-8 items-center gap-2 px-1 text-sm select-none cursor-pointer">
                <input
                  type="checkbox"
                  className="size-4 rounded border-input accent-primary"
                  {...register(`ingredients.${index}.optional`)}
                />
                <span className="text-muted-foreground">Optional</span>
              </label>

              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                disabled={ingredientFields.length <= 1}
                onClick={() => removeIngredient(index)}
                title="Remove ingredient"
                className="text-destructive hover:bg-destructive/10"
              >
                <Trash2 className="size-4" />
                <span className="sr-only">Remove ingredient</span>
              </Button>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Instructions */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2">
          <div>
            <CardTitle>Instructions</CardTitle>
            <CardDescription>
              Step-by-step cooking directions. Use arrows to reorder steps.
            </CardDescription>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleAddStep}
            className="gap-1.5"
          >
            <Plus className="size-3.5" />
            Add Step
          </Button>
        </CardHeader>
        <CardContent className="space-y-3">
          {instructionsArrayError && (
            <p className="text-xs text-destructive">{instructionsArrayError}</p>
          )}

          {instructions.map((step, index) => (
            <div
              key={index}
              className="flex items-start gap-2 rounded-lg border p-3"
            >
              <span className="mt-1.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                {index + 1}
              </span>

              <div className="flex-1 space-y-1">
                <Textarea
                  rows={2}
                  value={step}
                  placeholder={`Step ${index + 1} instructions...`}
                  aria-label={`Step ${index + 1}`}
                  aria-invalid={Boolean(errors.instructions?.[index])}
                  onChange={(e) => handleStepChange(index, e.target.value)}
                />
                {errors.instructions?.[index] && (
                  <p className="text-xs text-destructive">
                    {errors.instructions[index]?.message}
                  </p>
                )}
              </div>

              <div className="flex flex-col gap-1 shrink-0">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  disabled={index === 0}
                  onClick={() => handleMoveStep(index, "up")}
                  title="Move step up"
                >
                  <ArrowUp className="size-3.5" />
                  <span className="sr-only">Move up</span>
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  disabled={index === instructions.length - 1}
                  onClick={() => handleMoveStep(index, "down")}
                  title="Move step down"
                >
                  <ArrowDown className="size-3.5" />
                  <span className="sr-only">Move down</span>
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  disabled={instructions.length <= 1}
                  onClick={() => handleRemoveStep(index)}
                  title="Remove step"
                  className="text-destructive hover:bg-destructive/10"
                >
                  <Trash2 className="size-3.5" />
                  <span className="sr-only">Remove step</span>
                </Button>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Form Actions */}
      <div className="flex items-center justify-end gap-3">
        <Button
          type="button"
          variant="outline"
          disabled={isSubmitting || isDeleting}
          onClick={() => router.back()}
        >
          Cancel
        </Button>
        <Button
          type="submit"
          disabled={isSubmitting || isUploading || isDeleting}
        >
          {isSubmitting
            ? mode === "create"
              ? "Saving..."
              : "Updating..."
            : mode === "create"
              ? currentStatus === "published"
                ? "Publish Recipe"
                : "Save Draft"
              : "Save Changes"}
        </Button>
      </div>
    </form>
  );
}
