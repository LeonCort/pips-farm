"""Offline GLB benchmark fixture, never loaded by the campaign.

From the repo root after python3 tools/build.py:
PIPS_COTTAGE_FIXTURE=build/cottage.json node tests/island-coverage.js ultra district
blender -b --factory-startup --python-exit-code 1 --python tools/cottage-glb.py

This is a data interchange test. The consuming renderer must reconstruct
the Island finishes from _COAT, choose one LOD and control snow visibility.
"""
import json
from pathlib import Path
import struct
import bpy
import numpy as np

base = Path(__file__).resolve().parents[1] / 'build'
fixture = json.loads((base / 'cottage.json').read_text())
output = base / 'cottage.glb'
scale = fixture['scale']


def xyz(values):
    # glTF/Three Y-up to Blender Z-up, preserving handedness.
    return [(x, -z, y) for x, y, z in np.array(values).reshape(-1, 3)]


if not bpy.app.background:
    raise RuntimeError('Run in a separate background Blender process')
bpy.ops.wm.read_factory_settings(use_empty=True)
for name, part in fixture['parts'].items():
    a = part['attributes']
    vertices = xyz(a['position'])
    n = len(vertices)
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], [(i, i+1, i+2) for i in range(0, n, 3)])
    mesh.update()
    mesh.polygons.foreach_set('use_smooth', np.ones(n//3, dtype=bool))
    mesh.normals_split_custom_set_from_vertices(xyz(a['normal']))
    uv = mesh.uv_layers.new()
    coords = np.array(a['uv'], dtype=np.float32).reshape(-1, 2)
    coords[:, 1] = 1 - coords[:, 1]
    uv.data.foreach_set('uv', coords.ravel())
    colors = mesh.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT')
    rgba = np.ones((n, 4), dtype=np.float32)
    rgba[:, :3] = np.array(a['color']).reshape(-1, 3)
    colors.data.foreach_set('color', rgba.ravel())
    mesh.attributes.new('_COAT', 'FLOAT', 'POINT').data.foreach_set('value', a['coat'])
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    obj.location = np.multiply(xyz(part['offset'])[0], scale)
    obj.scale = (scale,) * 3

bpy.ops.export_scene.gltf(filepath=str(output), export_format='GLB', export_yup=True,
                          export_attributes=True, export_vertex_color='ACTIVE',
                          export_active_vertex_color_when_no_material=True)

# Inspect the actual exported data, allowing for reordered or indexed vertices.
data = output.read_bytes()
magic, version, length, size, kind = struct.unpack_from('<4sIII4s', data)
assert (magic, version, length, kind) == (b'glTF', 2, len(data), b'JSON')
doc = json.loads(data[20:20+size])
binary = memoryview(data)[28+size:]


def read(index):
    a = doc['accessors'][index]
    view = doc['bufferViews'][a['bufferView']]
    dtype = np.dtype({5121:'u1', 5123:'<u2', 5125:'<u4', 5126:'<f4'}[a['componentType']])
    width = {'SCALAR':1, 'VEC2':2, 'VEC3':3, 'VEC4':4}[a['type']]
    start = view.get('byteOffset', 0) + a.get('byteOffset', 0)
    stride = view.get('byteStride', width*dtype.itemsize)
    values = np.ndarray((a['count'], width), dtype, binary, start, (stride, dtype.itemsize))
    return values / np.iinfo(dtype).max if a.get('normalized') else values


nodes = {node['name']:node for node in doc['nodes'] if 'mesh' in node}
assert nodes.keys() == fixture['parts'].keys()
for name, part in fixture['parts'].items():
    node = nodes[name]
    np.testing.assert_allclose(node['scale'], [scale]*3, atol=1e-6)
    np.testing.assert_allclose(node.get('translation', [0]*3), np.multiply(part['offset'], scale), atol=1e-6)
    np.testing.assert_allclose(node.get('rotation', [0,0,0,1]), [0,0,0,1], atol=1e-6)
    primitive, = doc['meshes'][node['mesh']]['primitives']
    ids = read(primitive['indices']).ravel() if 'indices' in primitive else slice(None)
    for key, field, width, tol in [('position','POSITION',3,1e-6), ('normal','NORMAL',3,0),
                                   ('coat','_COAT',1,0), ('uv','TEXCOORD_0',2,1e-5),
                                   ('color','COLOR_0',3,1e-4)]:
        actual = read(primitive['attributes'][field])[ids, :width]
        expected = np.array(part['attributes'][key]).reshape(-1, width)
        if field == 'NORMAL':
            # Blender quantises split normals. Bound their angular error.
            error = np.degrees(2*np.arcsin(np.linalg.norm(actual-expected, axis=1).max()/2))
            print(name, 'max normal deviation', error, 'degrees')
            assert error < .25
            continue
        np.testing.assert_allclose(actual, expected, atol=tol, rtol=0, err_msg=name+' '+field)
    print(name, len(actual)//3, 'triangles verified')
print(output.name, len(data), 'bytes verified')
