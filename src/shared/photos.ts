/**
 * Photos: MJ Pro by ciguleva (https://mjpro.ai), free to use in your own projects.
 * Served from their CDN, credited in the gallery footer. `thumb` is 400px wide, `src` up to 1600px.
 * All portrait 3:4 unless noted.
 */
const cdn = (id: string) => ({ src: `https://img.mjpro-img.com/v1600/collections/${id}.webp`, thumb: `https://img.mjpro-img.com/t400/collections/${id}.webp` })
export type Photo = { src: string; thumb: string; alt: string }
const bw = 'v82/fashion_photography_black_and_white_gradient_background_space_'
const nat = 'v82-preview/nature_editorial_photo_'

/** Black and white fashion figures on pale grey. */
export const figures: Photo[] = [
  { ...cdn(bw + '7b9a1a46-8238-4336-9171-c7b5fb0e475c_2'), alt: 'Figure in a white suit with mechanical legs' },
  { ...cdn(bw + 'f6f890ee-6fe9-4e9c-b662-cfed75d2f4da_3'), alt: 'Glossy black figure, legs apart' },
  { ...cdn(bw + '0f4b2ace-c658-4bc3-9ad6-180e8fb2f4da_0'), alt: 'Figure inside inflated transparent shapes' },
  { ...cdn(bw + '150267a1-52ae-4fcd-b31f-ce78c38e5d58_3'), alt: 'Face framed by two dark wings' },
  { ...cdn('v82/fashion_photography_black_and_white_gradient_background_--cha_9421a2e4-227c-450d-8dfd-e7ce7bb2fb32_1'), alt: 'Silhouette in a long gown' },
  { ...cdn(bw + 'da721285-2147-47de-93d5-e9d9a0deb457_1'), alt: 'Back of a figure with trailing ribbons' },
  { ...cdn(bw + '6aa14f88-51ac-4250-b328-6c35fbce1f97_0'), alt: 'Black dress made of folded blades' },
  { ...cdn(bw + 'bfad1d6a-db42-4288-af6b-bf994b4241f5_0'), alt: 'Figure behind a torn grey panel' },
  { ...cdn(bw + 'be413ad5-9900-4c46-be4b-4ef56a7e9208_1'), alt: 'Figure wrapped in clear ribbon' },
  { ...cdn(bw + '425157ae-9642-4cc5-adb5-ddfb2ead72f7_1'), alt: 'Mirrored dark silhouette' },
  { ...cdn(bw + 'da721285-2147-47de-93d5-e9d9a0deb457_3'), alt: 'Dark figure in motion blur' },
  { ...cdn(bw + 'e3c6523d-3a4e-4238-ba43-fcc53e1d6b4e_0'), alt: 'Blurred standing figure' },
]
/** Moody landscapes. */
export const landscapes: Photo[] = [
  { ...cdn(nat + '--chaos_30_--ar_34_--exp_10_--raw_--sr_ac0ab1ac-84e6-4da4-9cf7-3419d1f9f609_3'), alt: 'Hills under a dark sky' },
  { ...cdn(nat + '--chaos_50_--ar_34_--exp_10_--raw_--sr_7209f18e-cd9b-408d-a689-712235a6dd68_3'), alt: 'Clouds over a dark mountain' },
  { ...cdn(nat + 'brown_--chaos_50_--ar_34_--exp_10_--ra_795a9507-d5ed-4cf3-9993-ee6416c8a6dd_2'), alt: 'Grass bending in the wind' },
  { ...cdn(nat + '--chaos_50_--ar_34_--exp_10_--raw_--sr_7209f18e-cd9b-408d-a689-712235a6dd68_1'), alt: 'Lone tree below a pink cloud' },
  { ...cdn(nat + '--chaos_30_--ar_34_--exp_10_--raw_--sr_291a0e95-6e64-46c6-9ab7-e56507efef12_1'), alt: 'Tree on a golden slope' },
  { ...cdn('v82/in_the_style_of_minimalist_monochromatic_landscapes_--chaos_3_32ab6e6e-6197-4963-a031-509eee4e61ba_1'), alt: 'Dry grass and two peaks' },
  { ...cdn('v82-preview/High-end_editorial_landscape_--chaos_30_--ar_169_--exp_10_--r_81da47bb-6624-4d10-b95c-6e19df38f402_0'), alt: 'Mountain with low cloud (16:9)' },
]
/** Flowers on black. */
export const flowers: Photo[] = [
  { ...cdn('illustrative-3d/studio_photo_of_a_flower_a_black_background_motion_blur_--ar__65926fc6-b632-40d1-af49-9cfcbf093ed8_3'), alt: 'Pale flower in motion blur' },
  { ...cdn(nat + 'mauve_--chaos_50_--ar_34_--exp_30_--ra_22521a9d-012b-471c-a2a6-1406db165f52_1'), alt: 'Magnolias on black' },
  { ...cdn('v82-preview/A_close-up_photo_of_one_infinity_Biomorphic_branch_vase_shape_614711e6-d587-4fcd-bb2a-f3ba9a6ad598_2'), alt: 'White ruffled flower' },
  { ...cdn(nat + 'brown_--chaos_50_--ar_34_--exp_10_--ra_ecf6b1e0-eec0-499a-900d-a3216fe97fcb_2'), alt: 'Pink flower in low light' },
  { ...cdn('v82/in_the_style_of_solarization_--ar_34_--exp_20_--sref_47411308_6f25b99a-e923-4ef8-ac74-c3937b92e49b_3'), alt: 'Backlit flower' },
  { ...cdn('beauty/macro_photography_--ar_23_--sref_3544320784_--profile_57e8bjg_2bc02451-6562-4cae-a02d-756187c1c987_0'), alt: 'Blue translucent flower (2:3)' },
]
/** Loud and colourful: illustrations and objects. Squares unless noted. */
export const colour: Photo[] = [
  { ...cdn('v82/illustration_--sref_491565450410_6083444921_8177112200_733766_cacf24bc-6dee-4af5-9158-3d1e75c23b2b_0'), alt: 'Face with blue hair' },
  { ...cdn('v82/illustration_food_--sref_491565450410_6083444921_8177112200_7_195a8547-cd6d-4767-9ed5-df1c8dc19c23_1'), alt: 'Blue and orange still life' },
  { ...cdn('v82-preview/close-up_photo_of_a_inky_blue_electric_color_color_of_Cacti_t_0325a22e-d998-4ccb-ae8c-780e4a1b8c5d_3'), alt: 'Electric blue cactus (2:3)' },
  { ...cdn('v82/illustration_--sref_491565450410_6083444921_8177112200_733766_36e7b823-cdf2-4a99-9348-7d18e0d9cf94_3'), alt: 'Blue figure with a vase' },
  { ...cdn('v82/in_the_style_of_organic_material_--chaos_30_--ar_45_--exp_20_15ec8258-1fcd-4a14-9de8-8f55da106d58_3'), alt: 'Organic blue sculpture (4:5)' },
  { ...cdn('v82-preview/character_--ar_9151_--sref_3016930748_--profile_s8c6hi2_--hd_29b07b5c-36ad-4453-927d-a5d5d3345a49_0'), alt: 'Yellow painted face (16:9)' },
  { ...cdn('v82/illustration_seasonal_holidays_--sref_491565450410_6083444921_2d56e77b-31dd-4de5-882d-96019ab0b721_0'), alt: 'Cut-out plants and a sun' },
  { ...cdn('v81/_--chaos_30_--ar_169_--exp_10_--sref_3126551149_--profile_d4c_3dd3fe2d-181d-40e1-9280-8a5e48ee0f57_1'), alt: 'Geometric face (16:9)' },
  { ...cdn('v82-preview/httpss_mj_runP5tjWyRJbJY_httpss_mj_runuvhhJmZunW0_httpss_mj_r_c5a1ceeb-c04f-4e0f-8c3d-6b04212908bc_0'), alt: 'Person in a patterned coat (9:16)' },
  { ...cdn('v82-preview/httpss_mj_runP5tjWyRJbJY_httpss_mj_runuvhhJmZunW0_httpss_mj_r_44e83af7-a7e8-4c12-8b3b-3706fae50e12_0'), alt: 'Stack of knitted figures (4:5)' },
  { ...cdn('illustrative-3d/synthetic_form_of_life_--chaos_30_--ar_916_--exp_20_--sref_17_a90b9b83-bdda-46c9-b7ff-4217130e531b_3'), alt: 'Textured spheres (9:16)' },
]
/** People in colour, film look. */
export const people: Photo[] = [
  { ...cdn('v81/soft_natural_light_portrait_editorial_--chaos_30_--ar_45_--ex_f946e73d-b7b3-4e64-8867-7f3afba445d2_3'), alt: 'Person with red hair and a knitted collar (4:5)' },
  { ...cdn('v81/editorial_fashion_shoot_with_model_walking_on_wet_pavement_re_76a4eda4-cd71-441c-8655-7f2a925ec9c1_1'), alt: 'Person crossing a wet street at night (4:5)' },
  { ...cdn('v8-alpha/portrait_moment_black_background_--chaos_5_--ar_34_--raw_--sr_bda48c45-00ec-429d-903a-8a2f0518f69a_0'), alt: 'Person in a white shirt, half in shadow' },
  { ...cdn('v81/editorial_portrait_with_reflective_surfaces_--chaos_30_--ar_4_570703fc-1ecc-4f73-9300-f9617a5b927e_1'), alt: 'Close portrait with round glasses (4:5)' },
]
/** A room with tables in dappled light (5:6). */
export const room: Photo = { ...cdn('v82/photo_creative_office_--chaos_20_--ar_12581523_--exp_10_--sre_897832e1-37b9-4865-bd55-2e887cfc5208_0'), alt: 'Tables in dappled light' }
