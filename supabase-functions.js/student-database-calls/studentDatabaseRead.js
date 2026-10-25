import 'dotenv/config'
import { createClient } from '@supabase/supabase-js'

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_KEY)

export async function getAllStudents() {
  const { data, error } = await supabase
    .from('Student Info Database')
    .select('*')
    .order('student_key')

  if (error) {
    console.error('could not get students:', error.message)
    return []
  }
  return data
}

export async function getStudent(studentKey) {
  const { data, error } = await supabase
    .from('Student Info Database')
    .select('*')
    .eq('student_key', studentKey)
    .single()

  if (error) {
    console.error('could not get student:', error.message)
    return null
  }
  return data
}

// ex: getStudentsBy('first_generation', true) or getStudentsBy('grad_undergrad', 'graduate')
export async function getStudentsBy(column, value) {
  const { data, error } = await supabase
    .from('Student Info Database')
    .select('*')
    .eq(column, value)
    .order('student_key')

  if (error) {
    console.error('could not get students:', error.message)
    return []
  }
  return data
}

// test, have to log in first or the table wont return anything
async function test() {
  const { error } = await supabase.auth.signInWithPassword({
    email: process.env.TEST_EMAIL,
    password: process.env.TEST_PASSWORD,
  })

  if (error) {
    console.error('login failed:', error.message)
    return
  }

  const students = await getAllStudents()
  console.log('total students:', students.length)
  console.log(await getStudent('TS00001'))
  console.log('first gen:', (await getStudentsBy('first_generation', true)).length)
}

test()
