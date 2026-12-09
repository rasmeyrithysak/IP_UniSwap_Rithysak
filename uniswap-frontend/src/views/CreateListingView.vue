<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useCategoriesStore } from '@/stores/categories'
import { useListingsStore } from '@/stores/listings'
import { readAsDataUrl, validateImage } from '@/utils/image'

type Field = 'title' | 'description' | 'price' | 'categoryId'

const router = useRouter()
const auth = useAuthStore()
const categories = useCategoriesStore()
const listings = useListingsStore()

const form = reactive({ title: '', description: '', price: '', categoryId: '' })
const errors = reactive<Record<Field, string>>({
  title: '',
  description: '',
  price: '',
  categoryId: '',
})

// Photo is optional. Preview and file name are UI-only state.
const fileInput = ref<HTMLInputElement | null>(null)
const photoName = ref('')
const photoPreview = ref('')
const photoError = ref('')

const submitting = ref(false)
const submitError = ref<string | null>(null)

onMounted(() => categories.fetchAll())

async function onPhotoChange(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return

  const message = validateImage(file)
  if (message) {
    photoError.value = message
    photoName.value = ''
    photoPreview.value = ''
    input.value = ''
    return
  }

  photoError.value = ''
  photoName.value = file.name
  try {
    photoPreview.value = await readAsDataUrl(file)
  } catch (e) {
    photoError.value = e instanceof Error ? e.message : 'Could not read the photo'
    photoName.value = ''
    photoPreview.value = ''
  }
}

function validate(): boolean {
  const price = Number(form.price)
  errors.title = form.title.trim().length >= 3 ? '' : 'Title must be at least 3 characters'
  errors.description =
    form.description.trim().length >= 10 ? '' : 'Description must be at least 10 characters'
  errors.price = form.price !== '' && price > 0 ? '' : 'Price must be greater than 0'
  errors.categoryId = form.categoryId ? '' : 'Choose a category'
  return Object.values(errors).every((m) => m === '') && !photoError.value
}

async function onSubmit() {
  submitError.value = null
  if (!auth.user || !validate()) return
  submitting.value = true
  try {
    const created = await listings.create({
      title: form.title.trim(),
      description: form.description.trim(),
      price: Number(form.price),
      categoryId: Number(form.categoryId),
      userId: auth.user.id,
      ...(photoPreview.value ? { imageUrl: photoPreview.value } : {}),
    })
    await router.push({ name: 'listing-detail', params: { id: created.id } })
  } catch (e) {
    submitError.value = e instanceof Error ? e.message : 'Could not create listing'
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <main>
    <h1>Create listing</h1>

    <p v-if="!auth.isLoggedIn">
      You need to <RouterLink to="/login">log in</RouterLink> to sell an item.
    </p>

    <form v-else novalidate @submit.prevent="onSubmit">
      <div>
        <label for="title">Title</label>
        <input id="title" v-model="form.title" type="text" :aria-invalid="!!errors.title" />
        <p v-if="errors.title" role="alert">{{ errors.title }}</p>
      </div>

      <div>
        <label for="description">Description</label>
        <textarea
          id="description"
          v-model="form.description"
          rows="4"
          :aria-invalid="!!errors.description"
        ></textarea>
        <p v-if="errors.description" role="alert">{{ errors.description }}</p>
      </div>

      <div>
        <label for="price">Price ($)</label>
        <input
          id="price"
          v-model="form.price"
          type="number"
          min="0"
          step="0.01"
          :aria-invalid="!!errors.price"
        />
        <p v-if="errors.price" role="alert">{{ errors.price }}</p>
      </div>

      <div>
        <label for="category">Category</label>
        <select id="category" v-model="form.categoryId" :aria-invalid="!!errors.categoryId">
          <option value="">Select a category</option>
          <option v-for="c in categories.items" :key="c.id" :value="c.id">{{ c.name }}</option>
        </select>
        <p v-if="errors.categoryId" role="alert">{{ errors.categoryId }}</p>
      </div>

      <div>
        <label for="photo-button">Photo</label>
        <div class="photo-box" :class="{ invalid: !!photoError }">
          <img v-if="photoPreview" :src="photoPreview" alt="Selected photo preview" />
          <span v-else>Choose a photo</span>
          <span v-if="photoName" class="file-name">{{ photoName }}</span>
          <button id="photo-button" type="button" @click="fileInput?.click()">
            {{ photoPreview ? 'Change photo' : 'Select file' }}
          </button>
          <input
            ref="fileInput"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            hidden
            @change="onPhotoChange"
          />
        </div>
        <small>Optional. JPG, PNG or WebP, up to 1 MB.</small>
        <p v-if="photoError" role="alert">{{ photoError }}</p>
      </div>

      <p v-if="submitError" role="alert">{{ submitError }}</p>

      <button type="submit" :disabled="submitting">
        {{ submitting ? 'Saving...' : 'Create listing' }}
      </button>
    </form>
  </main>
</template>

<style scoped>
.photo-box {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  min-height: 160px;
  padding: 1rem;
  border: 1px dashed var(--color-border);
  border-radius: 8px;
}

.photo-box.invalid {
  border-color: #dc2626;
}

.photo-box img {
  width: 160px;
  aspect-ratio: 4 / 3;
  object-fit: cover;
  border-radius: 8px;
}

.file-name {
  opacity: 0.7;
  font-size: 0.85rem;
}
</style>
